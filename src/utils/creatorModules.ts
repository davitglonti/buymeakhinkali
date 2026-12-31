export type CreatorPresetId = 'streamer' | 'creator' | 'influencer' | 'minimal';

export interface CreatorModuleFlags {
  goalsEnabled: boolean;
  obsEnabled: boolean;
  mediaShareEnabled: boolean;
  greetingEnabled: boolean;
  membershipEnabled: boolean;
}

export const ALL_MODULES_OFF: CreatorModuleFlags = {
  goalsEnabled: false,
  obsEnabled: false,
  mediaShareEnabled: false,
  greetingEnabled: false,
  membershipEnabled: false,
};

export interface CreatorPresetMeta {
  id: CreatorPresetId;
  emoji: string;
  title: string;
  subtitle: string;
  modules: Partial<CreatorModuleFlags>;
}

export const CREATOR_PRESETS: CreatorPresetMeta[] = [
  {
    id: 'streamer',
    emoji: '🎮',
    title: 'სტრიმერი (YouTube / Twitch)',
    subtitle: 'OBS ლაივ ალერტები, ვიდეოს გაშვება (ქეიფი) და სტრიმის მიზნები.',
    modules: { obsEnabled: true, mediaShareEnabled: true, goalsEnabled: true },
  },
  {
    id: 'creator',
    emoji: '🎥',
    title: 'კრეატორი / პოდკასტერი',
    subtitle: 'ხინკლის კლუბის ყოველთვიური წევრები, ბეჯები და პროექტის მიზნები.',
    modules: { membershipEnabled: true, goalsEnabled: true },
  },
  {
    id: 'influencer',
    emoji: '🥂',
    title: 'ინფლუენსერი / ბლოგერი',
    subtitle: 'პერსონალური ვიდეო-სადღეგრძელოების და მილოცვების შეკვეთა.',
    modules: { greetingEnabled: true },
  },
  {
    id: 'minimal',
    emoji: '🥟',
    title: 'მხოლოდ სწრაფი მხარდაჭერა',
    subtitle: 'მინიმალისტური გვერდი: მხოლოდ ხინკალი და ქართული სუფრა.',
    modules: {},
  },
];

export function resolveModulesFromPresets(presets: CreatorPresetId[]): CreatorModuleFlags {
  const result: CreatorModuleFlags = { ...ALL_MODULES_OFF };
  const active = presets.filter((p) => p !== 'minimal');
  for (const presetId of active) {
    const meta = CREATOR_PRESETS.find((p) => p.id === presetId);
    if (!meta) continue;
    if (meta.modules.goalsEnabled) result.goalsEnabled = true;
    if (meta.modules.obsEnabled) result.obsEnabled = true;
    if (meta.modules.mediaShareEnabled) result.mediaShareEnabled = true;
    if (meta.modules.greetingEnabled) result.greetingEnabled = true;
    if (meta.modules.membershipEnabled) result.membershipEnabled = true;
  }
  return result;
}
