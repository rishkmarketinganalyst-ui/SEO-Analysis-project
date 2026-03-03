export interface ParsedReport {
  platformName: string;
  date: string;
  newCtm: number;
  registered: number;
  firstTopUp: number;
  dailyTopUp: number;
  rawText: string;
}

export function normalizePlatformName(name: string): string {
  return name
    .replace(/DAILY REPORT|Banner|Join|Now|!|\(W\)|\(KB\)|Register|Now|Official|Site|Link|Website|App|SEO Report/gi, '')
    .replace(/[:\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseRawReport(text: string): ParsedReport[] {
  const results: ParsedReport[] = [];
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  
  // 1. Extract Date - Improved regex to handle more formats
  // Matches: 01/04/2025, 01-04-2025, 1/4/25, 2025-04-01
  const dateMatch = text.match(/(\d{1,4})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  let reportDate = new Date().toISOString().split('T')[0];

  if (dateMatch) {
    let p1 = dateMatch[1];
    let p2 = dateMatch[2];
    let p3 = dateMatch[3];
    
    if (p1.length === 4) {
      // YYYY-MM-DD
      reportDate = `${p1}-${p2.padStart(2, '0')}-${p3.padStart(2, '0')}`;
    } else {
      // DD/MM/YYYY or MM/DD/YYYY
      let day = parseInt(p1);
      let month = parseInt(p2);
      let year = p3.length === 2 ? `20${p3}` : p3;
      
      if (day > 12) {
        // Definitely DD/MM
        reportDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      } else if (month > 12) {
        // Definitely MM/DD
        reportDate = `${year}-${day.toString().padStart(2, '0')}-${month.toString().padStart(2, '0')}`;
      } else {
        // Ambiguous, assume DD/MM/YYYY as per common usage in these reports
        reportDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      }
    }
  }

  let currentPlatform: string | null = null;
  let currentData: Partial<ParsedReport> = {};

  const flush = () => {
    if (currentPlatform && (
      currentData.newCtm !== undefined || 
      currentData.registered !== undefined || 
      currentData.dailyTopUp !== undefined ||
      currentData.firstTopUp !== undefined
    )) {
      results.push({
        platformName: currentPlatform,
        date: reportDate,
        newCtm: currentData.newCtm || 0,
        registered: currentData.registered || 0,
        firstTopUp: currentData.firstTopUp || 0,
        dailyTopUp: currentData.dailyTopUp || 0,
        rawText: text
      });
    }
  };

  const extractNumber = (line: string) => {
    const matches = line.match(/(-?\d+(?:\.\d+)?)/g);
    if (matches) {
      const lastMatch = matches[matches.length - 1];
      return Math.abs(parseFloat(lastMatch));
    }
    return null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lowerLine = line.toLowerCase();
    
    if (lowerLine.includes('seo report') && (lowerLine.includes('202') || lowerLine.includes('/'))) continue;

    const isDailyTopUp = lowerLine.includes('daily top up') || lowerLine.includes('dtu') || lowerLine.includes('daily topup');
    const isFirstTopUp = (lowerLine.includes('first top up') || lowerLine.includes('ftu') || lowerLine.includes('first topup')) && !isDailyTopUp;
    const isNewCtm = (lowerLine.includes('new ctm') || lowerLine.includes('ctm')) && !isFirstTopUp && !isDailyTopUp;
    const isRegistered = lowerLine.includes('registered') || lowerLine.includes('reg') || lowerLine.includes('register');
    
    const isAnyMetric = isDailyTopUp || isFirstTopUp || isNewCtm || isRegistered;

    if (!isAnyMetric && line.length > 2) {
      const nextLines = lines.slice(i + 1, i + 5);
      const metricsFollow = nextLines.some(nl => /new ctm|registered|top up|ctm|reg|dtu|ftu|topup/i.test(nl.toLowerCase()));
      
      if (metricsFollow) {
        flush();
        currentPlatform = normalizePlatformName(line);
        currentData = {};
        continue;
      }
    }

    if (currentPlatform) {
      const val = extractNumber(line);
      if (val !== null) {
        if (isDailyTopUp) currentData.dailyTopUp = val;
        else if (isFirstTopUp) currentData.firstTopUp = val;
        else if (isNewCtm) currentData.newCtm = val;
        else if (isRegistered) currentData.registered = val;
      }
    }
  }

  flush();
  return results;
}
