export async function sendTelegramDonationNotice(params: {
  chatId: string;
  creatorName: string;
  supporterName: string;
  khinkaliCount: number;
  amountGel: number;
  message: string;
  tierLabel?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = params.chatId.trim();

  if (!chatId) {
    return { sent: false, reason: 'no_chat_id' };
  }

  const lines = [
    `🥟 ახალი მხარდაჭერა — ${params.creatorName}!`,
    `👤 მხარდამჭერი: ${params.supporterName}`,
    params.tierLabel
      ? `🍽️ არჩევანი: ${params.tierLabel} (${params.amountGel} ₾)`
      : `🥟 რაოდენობა: ${params.khinkaliCount} ხინკალი (${params.amountGel} ₾)`,
    params.message ? `💬 „${params.message}“` : '',
  ].filter(Boolean);

  if (!token) {
    console.log(`[telegram-sandbox] -> chat ${chatId}:\n${lines.join('\n')}`);
    return { sent: false, reason: 'missing_bot_token' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: `http_${res.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: 'network_error' };
  }
}
