/**
 * DeepSeek Chat API - Captured Data Analyzer
 *
 * Analyzes captured JSON data and generates endpoint summaries.
 *
 * Usage:
 *   bun run scripts/analyze.ts --input captured-data/capture-<id>.json
 *
 * Options:
 *   --input        Path to captured JSON file (required)
 *   --output       Output directory for analysis (default: ./analysis)
 */

import * as fs from 'fs';
import * as path from 'path';

interface CapturedData {
  sessionId: string;
  timestamp: number;
  requests: Array<{
    timestamp: number;
    method: string;
    url: string;
    headers: Record<string, string>;
    postData: string | null;
  }>;
  responses: Array<{
    timestamp: number;
    method: string;
    url: string;
    status: number;
    headers: Record<string, string>;
    body: string | null;
  }>;
}

function parseArgs(): { input: string; output: string } {
  const args = process.argv.slice(2);
  const get = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };
  return {
    input: get('--input') || '',
    output: get('--output') || './analysis',
  };
}

interface EndpointSummary {
  method: string;
  path: string;
  count: number;
  statusCodes: number[];
  sampleRequest?: unknown;
  sampleResponse?: unknown;
}

function extractPath(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

function analyzeData(data: CapturedData): EndpointSummary[] {
  const endpointMap = new Map<string, EndpointSummary>();

  for (const req of data.requests) {
    const path = extractPath(req.url);
    const key = `${req.method} ${path}`;

    if (!endpointMap.has(key)) {
      endpointMap.set(key, {
        method: req.method,
        path,
        count: 0,
        statusCodes: [],
      });
    }

    const summary = endpointMap.get(key)!;
    summary.count++;

    // Store sample request body
    if (req.postData && !summary.sampleRequest) {
      try {
        summary.sampleRequest = JSON.parse(req.postData);
      } catch {
        summary.sampleRequest = req.postData;
      }
    }
  }

  for (const res of data.responses) {
    const path = extractPath(res.url);
    const key = `${res.method} ${path}`;

    const summary = endpointMap.get(key);
    if (summary) {
      if (!summary.statusCodes.includes(res.status)) {
        summary.statusCodes.push(res.status);
      }
      // Store sample response body
      if (res.body && !summary.sampleResponse) {
        try {
          if (res.body.startsWith('{') || res.body.startsWith('[')) {
            summary.sampleResponse = JSON.parse(res.body);
          } else {
            summary.sampleResponse = res.body.substring(0, 500);
          }
        } catch {
          summary.sampleResponse = res.body.substring(0, 500);
        }
      }
    }
  }

  return Array.from(endpointMap.values()).sort((a, b) => a.path.localeCompare(b.path));
}

function generateReport(summaries: EndpointSummary[]): string {
  const lines: string[] = [
    '# DeepSeek Chat API - Endpoint Analysis',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Total unique endpoints: ${summaries.length}`,
    '',
    '## Endpoints',
    '',
    '| Method | Path | Count | Status Codes |',
    '|--------|------|-------|-------------|',
  ];

  for (const s of summaries) {
    const statuses = s.statusCodes.join(', ') || '-';
    lines.push(`| ${s.method} | \`${s.path}\` | ${s.count} | ${statuses} |`);
  }

  lines.push('', '## Request/Response Samples', '');

  for (const s of summaries) {
    if (s.sampleRequest || s.sampleResponse) {
      lines.push(`### ${s.method} ${s.path}`);
      lines.push('');
      if (s.sampleRequest) {
        lines.push('**Request Body:**');
        lines.push('```json');
        lines.push(JSON.stringify(s.sampleRequest, null, 2));
        lines.push('```');
      }
      if (s.sampleResponse) {
        lines.push('**Response Body:**');
        lines.push('```json');
        lines.push(JSON.stringify(s.sampleResponse, null, 2));
        lines.push('```');
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}

function main() {
  const config = parseArgs();

  if (!config.input) {
    console.error('Usage: bun run scripts/analyze.ts --input captured-data/capture-<id>.json');
    process.exit(1);
  }

  console.log(`[analyze] Reading ${config.input}...`);
  const raw = fs.readFileSync(config.input, 'utf-8');
  const data: CapturedData = JSON.parse(raw);

  console.log(`[analyze] Found ${data.requests.length} requests, ${data.responses.length} responses`);

  const summaries = analyzeData(data);

  // Generate report
  const report = generateReport(summaries);
  const outputDir = config.output;
  fs.mkdirSync(outputDir, { recursive: true });
  const reportPath = path.join(outputDir, `analysis-${data.sessionId}.md`);
  fs.writeFileSync(reportPath, report, 'utf-8');

  // Generate JSON summary
  const jsonPath = path.join(outputDir, `endpoints-${data.sessionId}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(summaries, null, 2), 'utf-8');

  console.log(`[analyze] Report saved to ${reportPath}`);
  console.log(`[analyze] JSON summary saved to ${jsonPath}`);

  // Print quick summary
  console.log('\n[analyze] Endpoint Summary:');
  console.log('─'.repeat(80));
  for (const s of summaries) {
    console.log(`${s.method.padEnd(6)} ${s.path.padEnd(60)} x${s.count}`);
  }
}

main();
