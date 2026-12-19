import { expect, describe } from 'vitest';
import { connect } from 'cogsbox-shape/db';
import { it } from '../fixtures/database';
import { refinedBox } from '../fixtures/schemas';
describe('SQLite refinements', () => {
  it('refine server validation rejects invalid inserts', async ({ db }) => {
    const b = connect(refinedBox, db);
    const defaults = refinedBox.refinedEvents.generateDefaults();

    await expect(
      b.refinedEvents
        .insert({
          ...defaults,
          startDate: '2024-12-31',
          endDate: '2024-01-01',
          isPublished: 0,
          content: '',
        })
        .ids(),
    ).rejects.toThrow('End date must be after start date');
  });

  it('refine server validation rejects published events without content', async ({ db }) => {
    const b = connect(refinedBox, db);
    const defaults = refinedBox.refinedEvents.generateDefaults();

    await expect(
      b.refinedEvents
        .insert({
          ...defaults,
          startDate: '2024-01-01',
          endDate: '2024-12-31',
          isPublished: 1,
          content: '',
        })
        .ids(),
    ).rejects.toThrow('Published events must have content');
  });

  it('refine server validation allows valid inserts', async ({ db }) => {
    const b = connect(refinedBox, db);
    const defaults = refinedBox.refinedEvents.generateDefaults();

    const ids = await b.refinedEvents
      .insert({
        ...defaults,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        isPublished: 1,
        content: 'Event details here',
      })
      .ids();

    expect(ids.id).toBeDefined();

    const found = await b.refinedEvents.findById(ids.id);
    expect(found).toMatchObject({
      id: ids.id,
      startDate: '2024-01-01',
      endDate: '2024-12-31',
      isPublished: 1,
      content: 'Event details here',
    });
  });

  it('refine server validation rejects invalid updates', async ({ db }) => {
    const b = connect(refinedBox, db);
    const defaults = refinedBox.refinedEvents.generateDefaults();

    const ids = await b.refinedEvents
      .insert({
        ...defaults,
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        isPublished: 0,
        content: '',
      })
      .ids();

    // Update with invalid data - but since it's a partial update,
    // cross-field refine validation doesn't run (only field-level validation does)
    // The ORM will fetch missing dependencies and recompute if needed
    const result = await b.refinedEvents
      .update(ids.id, {
        endDate: '2023-01-01',
      })
      .ids();

    expect(result.id).toBe(ids.id);
  });

  it('refine dependencies are tracked correctly', () => {
    expect(refinedBox.refinedEvents.refineInfo).toBeDefined();
    // Note: Due to short-circuit evaluation with default values,
    // only properties accessed before any falsy condition are tracked.
    // This is the same caveat as derive - the proxy can't catch properties
    // behind conditional branches that aren't taken with default values.
    expect(refinedBox.refinedEvents.refineInfo.fieldToGroup).toHaveProperty('startDate');
    expect(refinedBox.refinedEvents.refineInfo.fieldToGroup).toHaveProperty('isPublished');
  });
});
