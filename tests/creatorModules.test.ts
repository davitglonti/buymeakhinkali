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

describe('dashboardNav always-visible structure', () => {
  it('keeps all key pages discoverable even when optional modules are off', () => {
    const nav = getDashboardNav('/dashboard', {
      goalsEnabled: false,
      obsEnabled: false,
      mediaShareEnabled: false,
      greetingEnabled: false,
      membershipEnabled: false,
    });
    const labels = nav.map((i) => i.label);
    assert.equal(labels.includes('მთავარი'), true);
    assert.equal(labels.includes('გაცემული თანხები'), true);
    assert.equal(labels.includes('მიზნები'), true);
    assert.equal(labels.includes('სადღეგრძელოები'), true);
    assert.equal(labels.includes('სტრიმი და ბონუსები'), true);
    assert.equal(labels.includes('მოდულები'), true);
    assert.equal(labels.includes('გვერდის რედაქტირება'), true);
    assert.equal(labels.includes('პარამეტრები'), true);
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
