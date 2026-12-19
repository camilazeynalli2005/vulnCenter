import { env } from './env';
import { sendMail } from './mail';
import { pool } from './db';

async function reportOwner(reportId: string) {
  const { rows } = await pool.query(
    `select r.id, r.title, r.status, u.email, u.name
     from reports r join users u on u.id = r.user_id where r.id = $1`,
    [reportId],
  );
  return rows[0];
}

export async function notifyReportChange(reportId: string, action: string): Promise<void> {
  try {
    const report = await reportOwner(reportId);
    if (!report) return;

    const text = `VulnCENTER: ${report.title} — ${action}. Status: ${report.status}`;
    await sendMail(report.email, `VulnCENTER — ${report.title}`, text);

    if (env.SLACK_WEBHOOK_URL) {
      await fetch(env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
    }
  } catch (error) {
    console.error('[notify] bildirim göndərilmədi:', error);
  }
}

export async function syncJira(reportId: string): Promise<void> {
  if (!env.JIRA_BASE_URL || !env.JIRA_EMAIL || !env.JIRA_API_TOKEN || !env.JIRA_PROJECT_KEY) return;
  try {
    const report = await reportOwner(reportId);
    if (!report) return;
    const auth = Buffer.from(`${env.JIRA_EMAIL}:${env.JIRA_API_TOKEN}`).toString('base64');
    await fetch(`${env.JIRA_BASE_URL.replace(/\/$/, '')}/rest/api/3/issue`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: env.JIRA_PROJECT_KEY },
          summary: report.title,
          description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: `VulnCENTER ${report.id} — ${report.status}` }] }] },
          issuetype: { name: 'Task' },
        },
      }),
    });
  } catch (error) {
    console.error('[jira] məsələ yaradılmadı:', error);
  }
}
