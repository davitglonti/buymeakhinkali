import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTwitchLogin,
  parseYouTubeAtomFeed,
  parseYouTubeChannelInput,
  parseYouTubeLiveHtml,
  verifyTwitchEventSubSignature,
} from '../server/liveStatus';

describe('liveStatus: parseTwitchLogin', () => {
  it('parses full URLs, short URLs, @handles, and plain logins', () => {
    assert.equal(parseTwitchLogin('https://www.twitch.tv/Nika_Stream'), 'nika_stream');
    assert.equal(parseTwitchLogin('twitch.tv/giorgi123/videos'), 'giorgi123');
    assert.equal(parseTwitchLogin('@datostream'), 'datostream');
    assert.equal(parseTwitchLogin('tamada_ge'), 'tamada_ge');
  });

  it('rejects invalid or non-Twitch inputs', () => {
    assert.equal(parseTwitchLogin(''), null);
    assert.equal(parseTwitchLogin('ab'), null);
    assert.equal(parseTwitchLogin('https://youtube.com/@nika'), null);
    assert.equal(parseTwitchLogin('bad login with spaces'), null);
  });
});

describe('liveStatus: parseYouTubeChannelInput', () => {
  it('parses UC channel IDs, @handles, and channel URLs', () => {
    assert.deepEqual(parseYouTubeChannelInput('UC1234567890123456789012'), {
      type: 'channel_id',
      value: 'UC1234567890123456789012',
      canonicalLiveUrl: 'https://www.youtube.com/channel/UC1234567890123456789012/live',
    });
    assert.deepEqual(parseYouTubeChannelInput('https://www.youtube.com/@nika_ge'), {
      type: 'handle',
      value: '@nika_ge',
      canonicalLiveUrl: 'https://www.youtube.com/@nika_ge/live',
    });
    assert.deepEqual(parseYouTubeChannelInput('@nika.streams'), {
      type: 'handle',
      value: '@nika.streams',
      canonicalLiveUrl: 'https://www.youtube.com/@nika.streams/live',
    });
    assert.deepEqual(parseYouTubeChannelInput('https://youtube.com/c/NikaChannel'), {
      type: 'custom',
      value: 'NikaChannel',
      canonicalLiveUrl: 'https://www.youtube.com/c/NikaChannel/live',
    });
  });

  it('rejects non-YouTube or invalid inputs', () => {
    assert.equal(parseYouTubeChannelInput(''), null);
    assert.equal(parseYouTubeChannelInput('https://twitch.tv/nika'), null);
    assert.equal(parseYouTubeChannelInput('https://youtube.com/'), null);
  });
});

describe('liveStatus: parseYouTubeLiveHtml', () => {
  it('detects active live stream and extracts metadata', () => {
    const html = `
      <link rel="canonical" href="https://www.youtube.com/watch?v=dQw4w9WgXcQ">
      <meta property="og:title" content="საღამოს სტრიმი &amp; ქეიფი">
      <meta itemprop="channelId" content="UC1234567890123456789012">
      <meta itemprop="isLiveBroadcast" content="True">
      <script>
        var data = {"isLiveNow":true,"isLive":true,"concurrentViewers":"142","startTimestamp":"2027-01-02T10:00:00Z"};
      </script>
    `;
    const res = parseYouTubeLiveHtml(html);
    assert.equal(res.channelId, 'UC1234567890123456789012');
    assert.ok(res.live);
    assert.equal(res.live.platform, 'youtube');
    assert.equal(res.live.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    assert.equal(res.live.title, 'საღამოს სტრიმი & ქეიფი');
    assert.equal(res.live.viewerCount, 142);
    assert.equal(res.live.startedAt, '2027-01-02T10:00:00.000Z');
  });

  it('ignores upcoming scheduled streams', () => {
    const html = `
      <meta itemprop="channelId" content="UC1234567890123456789012">
      <script>{"isUpcoming":true,"isLiveNow":true,"videoId":"abc123def45"}</script>
    `;
    const res = parseYouTubeLiveHtml(html);
    assert.equal(res.channelId, 'UC1234567890123456789012');
    assert.equal(res.live, null);
  });

  it('returns null when channel is offline', () => {
    const html = `
      <meta itemprop="channelId" content="UC1234567890123456789012">
      <script>{"videoId":"abc123def45","isLive":false}</script>
    `;
    const res = parseYouTubeLiveHtml(html);
    assert.equal(res.channelId, 'UC1234567890123456789012');
    assert.equal(res.live, null);
  });
});

describe('liveStatus: parseYouTubeAtomFeed', () => {
  it('extracts videoId, channelId, and title from WebSub Atom XML', () => {
    const xml = `
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
        <entry>
          <yt:videoId>AbCdEf12345</yt:videoId>
          <yt:channelId>UC1234567890123456789012</yt:channelId>
          <title>Live &amp; Q&amp;A</title>
        </entry>
      </feed>
    `;
    const entries = parseYouTubeAtomFeed(xml);
    assert.deepEqual(entries, [
      {
        videoId: 'AbCdEf12345',
        channelId: 'UC1234567890123456789012',
        title: 'Live & Q&A',
      },
    ]);
  });
});

describe('liveStatus: verifyTwitchEventSubSignature', () => {
  it('accepts valid HMAC-SHA256 signature and rejects tampered body', () => {
    const secret = 'test-twitch-secret';
    const messageId = 'msg-123';
    const timestamp = '2027-01-02T10:00:00Z';
    const rawBody = JSON.stringify({ subscription: { type: 'stream.online' } });
    const sig =
      'sha256=' +
      crypto.createHmac('sha256', secret).update(messageId + timestamp + rawBody).digest('hex');

    assert.equal(
      verifyTwitchEventSubSignature({
        messageId,
        timestamp,
        rawBody,
        signatureHeader: sig,
        secret,
      }),
      true
    );

    assert.equal(
      verifyTwitchEventSubSignature({
        messageId,
        timestamp,
        rawBody: rawBody + ' ',
        signatureHeader: sig,
        secret,
      }),
      false
    );
  });
});
