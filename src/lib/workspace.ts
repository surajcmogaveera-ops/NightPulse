const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/contacts.readonly',
].join(' ');

let inMemoryWorkspaceAccessToken: string | null = null;
let tokenExpiresAt = 0;

export function getInMemoryWorkspaceToken(): string | null {
  if (!inMemoryWorkspaceAccessToken) return null;
  if (tokenExpiresAt && Date.now() > tokenExpiresAt) {
    inMemoryWorkspaceAccessToken = null;
    tokenExpiresAt = 0;
    return null;
  }
  return inMemoryWorkspaceAccessToken;
}

export function clearInMemoryWorkspaceToken(): void {
  inMemoryWorkspaceAccessToken = null;
  tokenExpiresAt = 0;
}

export async function requestGoogleWorkspaceToken(clientId: string): Promise<string> {
  const existing = getInMemoryWorkspaceToken();
  if (existing) return existing;

  if (!clientId) {
    throw new Error('Google OAuth Client ID is not configured.');
  }

  const googleGlobal = (window as unknown as { google?: any }).google;
  if (!googleGlobal?.accounts?.oauth2?.initTokenClient) {
    throw new Error('Google Identity Services script is still loading. Please retry in a moment.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = googleGlobal.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: WORKSPACE_SCOPES,
      callback: (resp: { access_token?: string; expires_in?: number; error?: string }) => {
        if (resp?.error || !resp?.access_token) {
          reject(new Error(resp?.error || 'Google Workspace authorization was cancelled.'));
          return;
        }
        inMemoryWorkspaceAccessToken = resp.access_token;
        const expiresSec = Number(resp.expires_in || 3500);
        tokenExpiresAt = Date.now() + Math.max(60, expiresSec - 60) * 1000;
        resolve(resp.access_token);
      },
      error_callback: (err: { message?: string; type?: string }) => {
        reject(new Error(err?.message || err?.type || 'Google Workspace popup closed or blocked.'));
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

export interface WorkspaceCalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string;
}

export interface WorkspaceContact {
  resourceName: string;
  name: string;
  email: string;
  phone: string;
}

export async function listUpcomingCalendarEvents(
  accessToken: string
): Promise<WorkspaceCalendarEvent[]> {
  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(
    now
  )}&maxResults=8&singleEvents=true&orderBy=startTime`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Calendar read failed (${res.status}): ${body.slice(0, 160)}`);
  }
  const data = await res.json();
  return (data.items || []).map((item: any) => ({
    id: item.id,
    summary: item.summary || 'Scheduled Event',
    start: item.start?.dateTime || item.start?.date || '',
    end: item.end?.dateTime || item.end?.date || '',
    location: item.location || '',
  }));
}

export async function createJourneyCheckinCalendarEvent(
  accessToken: string,
  payload: {
    summary: string;
    description: string;
    location: string;
    startIso: string;
    endIso: string;
  }
): Promise<{ id: string; htmlLink?: string }> {
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: payload.summary,
        location: payload.location,
        description: payload.description,
        start: { dateTime: payload.startIso },
        end: { dateTime: payload.endIso },
      }),
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Calendar event creation failed (${res.status}): ${body.slice(0, 160)}`);
  }
  const data = await res.json();
  return { id: data.id, htmlLink: data.htmlLink };
}

export async function fetchGoogleContacts(
  accessToken: string
): Promise<WorkspaceContact[]> {
  const res = await fetch(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=25',
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Contacts fetch failed (${res.status}): ${body.slice(0, 160)}`);
  }
  const data = await res.json();
  return (data.connections || [])
    .map((person: any) => ({
      resourceName: person.resourceName || String(Math.random()),
      name: person.names?.[0]?.displayName || 'Unnamed Contact',
      email: person.emailAddresses?.[0]?.value || '',
      phone: person.phoneNumbers?.[0]?.value || '',
    }))
    .filter((c: WorkspaceContact) => Boolean(c.email || c.phone));
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendSafetyEmailViaGmail(
  accessToken: string,
  payload: {
    to: string[];
    subject: string;
    body: string;
  }
): Promise<{ id: string; threadId?: string }> {
  const recipients = payload.to.filter(Boolean).join(', ');
  if (!recipients) {
    throw new Error('At least one recipient email address is required.');
  }
  const mime = [
    `To: ${recipients}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    `Subject: ${payload.subject}`,
    '',
    payload.body,
  ].join('\r\n');

  const raw = encodeBase64Url(mime);
  const res = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail dispatch failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  return { id: data.id, threadId: data.threadId };
}
