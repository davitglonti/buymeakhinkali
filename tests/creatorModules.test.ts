import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveModulesFromPresets } from '../src/utils/creatorModules';
import { getDashboardNav } from '../src/constants/dashboardNav';
import { modulesUpdateSchema, onboardingSchema } from '../server/validation';

describe('creatorModules: resolveModulesFromPresets', () => {
  it('keeps all optional modules off for minimal preset', () => {
    assert.deepEqual(resolveModulesFromPresets(['minimal']), {
      goalsEnabled: false,
      obsEnabled: false,
      mediaShareEnabled: false,
      greetingEnabled: false,
      membershipEnabled: false,
    });
  });

  it('enables streamer modules accurately', () => {
    assert.deepEqual(resolveModulesFromPresets(['streamer']), {
      goalsEnabled: true,
      obsEnabled: true,
      mediaShareEnabled: true,
      greetingEnabled: false,
      membershipEnabled: false,
    });
  });

  it('combines multiple presets and ignores minimal when paired', () => {
    assert.deepEqual(resolveModulesFromPresets(['minimal', 'creator', 'influencer']), {
      goalsEnabled: true,
      obsEnabled: false,
      mediaShareEnabled: false,
      greetingEnabled: true,
      membershipEnabled: true,
    });
  });
});

describe('dashboardNav streamlined 8-item structure', () => {
  it('keeps all 8 key pages discoverable even when optional modules are off', () => {
    const nav = getDashboardNav('/dashboard', {
      goalsEnabled: false,
      obsEnabled: false,
      mediaShareEnabled: false,
      greetingEnabled: false,
      membershipEnabled: false,
    });
    assert.equal(nav.length, 8);
    const labels = nav.map((i) => i.label);
    assert.deepEqual(labels, [
      'მთავარი',
      'მხარდამჭერები',
      'გადახდები',
      'მიზნები',
      'სადღეგრძელოები',
      'სტრიმი და კლუბი',
      'ჩემი დონაციები და VIP',
      'გვერდი და პარამეტრები',
    ]);
  });

  it('highlights parent sidebar item for merged sub-routes', () => {
    const analyticsNav = getDashboardNav('/dashboard/analytics');
    assert.equal(analyticsNav.find((i) => i.active)?.to, '/dashboard/supporters');

    const modulesNav = getDashboardNav('/dashboard/modules');
    assert.equal(modulesNav.find((i) => i.active)?.to, '/dashboard/profile');

    const settingsNav = getDashboardNav('/dashboard/settings');
    assert.equal(settingsNav.find((i) => i.active)?.to, '/dashboard/profile');
  });
});

describe('module & onboarding Zod schemas', () => {
  it('validates onboardingSchema', () => {
    assert.equal(onboardingSchema.safeParse({ presets: ['streamer'], greetingPriceGel: 40 }).success, true);
    assert.equal(onboardingSchema.safeParse({ presets: [] }).success, false);
    assert.equal(onboardingSchema.safeParse({ presets: ['unknown'] }).success, false);
  });

  it('validates modulesUpdateSchema', () => {
    assert.equal(modulesUpdateSchema.safeParse({ greetingEnabled: true, obsEnabled: false }).success, true);
    assert.equal(modulesUpdateSchema.safeParse({ goalsEnabled: 'yes' }).success, false);
  });
});
