/**
 * DeepSeek Chat API Network Capture Script
 *
 * Captures all API network traffic from chat.deepseek.com.
 * Uses Playwright to automate the browser and intercept requests.
 *
 * Usage:
 *   bun run scripts/capture.ts --email user@example.com --password "pass"
 *
 * Options:
 *   --email        Login email (required)
 *   --password     Login password (required)
 *   --output       Output directory (default: ./captured-data)
 *   --headless     Run in headless mode (default: true)
 *   --timeout      Capture duration in ms after login (default: 60000)
 */

import { chromium, type Browser, type Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

interface CapturedRequest {
  timestamp: number;
  method: string;
  url: string;
  headers: Record<string, string>;
  postData: string | null;
}

interface CapturedResponse {
  timestamp: number;
  method: string;
  url: string;
  status: number;
  headers: Record<string, string>;
  body: string | null;
}

interface CapturedData {
  sessionId: string;
  timestamp: number;
  requests: CapturedRequest[];
  responses: CapturedResponse[];
}

function parseArgs(): { email: string; password: string; output: string; headless: boolean; timeout: number } {
  const args = process.argv.slice(2);
  const get = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };

  return {
    email: get('--email') || '',
    password: get('--password') || '',
    output: get('--output') || './captured-data',
    headless: args.includes('--headless') ? args[args.indexOf('--headless') + 1] !== 'false' : true,
    timeout: parseInt(get('--timeout') || '60000', 10),
  };
}

function filterRelevantUrl(url: string): boolean {
  const relevant = [
    '/api/v0/',
    'hif-leim.deepseek.com',
    'hif-dliq.deepseek.com',
  ];
  return relevant.some((r) => url.includes(r));
}

async function capturePage(page: Page, outputDir: string, timeout: number): Promise<void> {
  const requests: CapturedRequest[] = [];
  const responses: CapturedResponse[] = [];

  page.on('request', (request) => {
    if (!filterRelevantUrl(request.url())) return;
    requests.push({
      timestamp: Date.now(),
      method: request.method(),
      url: request.url(),
      headers: request.headers() as Record<string, string>,
      postData: request.postData(),
    });
  });

  page.on('response', async (response) => {
    if (!filterRelevantUrl(response.url())) return;
    let body: string | null = null;
    try {
      body = await response.text();
      // Limit body size to 1MB
      if (body.length > 1_000_000) {
        body = body.substring(0, 1_000_000) + '\n... [truncated]';
      }
    } catch {
      body = null;
    }
    responses.push({
      timestamp: Date.now(),
      method: response.request().method(),
      url: response.url(),
      status: response.status(),
      headers: response.headers() as Record<string, string>,
      body,
    });
  });

  console.log(`[capture] Capturing network traffic for ${timeout}ms...`);
  await page.waitForTimeout(timeout);

  // Save captured data
  const capturedData: CapturedData = {
    sessionId: Date.now().toString(),
    timestamp: Date.now(),
    requests,
    responses,
  };

  const filePath = path.join(outputDir, `capture-${capturedData.sessionId}.json`);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(capturedData, null, 2), 'utf-8');

  console.log(`[capture] Saved ${requests.length} requests and ${responses.length} responses to ${filePath}`);
}

async function main() {
  const config = parseArgs();

  if (!config.email || !config.password) {
    console.error('Usage: bun run scripts/capture.ts --email user@example.com --password "pass"');
    process.exit(1);
  }

  console.log(`[capture] Launching browser (headless: ${config.headless})...`);
  const browser: Browser = await chromium.launch({ headless: config.headless });
  const context = await browser.newContext({
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
  });
  const page: Page = await context.newPage();

  try {
    // Navigate to login page
    console.log('[capture] Navigating to chat.deepseek.com...');
    await page.goto('https://chat.deepseek.com/', { waitUntil: 'networkidle' });

    // Check if we need to login
    const currentUrl = page.url();
    if (currentUrl.includes('sign_in')) {
      console.log('[capture] Logging in...');
      await page.getByPlaceholder(/Номер телефона/i).fill(config.email);
      await page.getByPlaceholder(/Пароль/i).fill(config.password);
      await page.getByRole('button', { name: /Войти/, exact: true }).click();
      await page.waitForURL('**/chat**', { timeout: 30000 });
      console.log('[capture] Login successful!');
    } else {
      console.log('[capture] Already logged in.');
    }

    // Start capturing
    await capturePage(page, config.output, config.timeout);

    console.log('[capture] Done!');
  } catch (err) {
    console.error('[capture] Error:', err);
    // Save what we have
    await capturePage(page, config.output, 1000);
  } finally {
    await browser.close();
  }
}

main();
