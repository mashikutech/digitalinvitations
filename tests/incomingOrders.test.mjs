import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

test('eMichango queue and staff actions reflect the order version and permissions', async t => {
  const vite = await createServer({ server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  t.after(() => vite.close());
  const { Queue, OrderDetails } = await vite.ssrLoadModule('/src/components/pages/IncomingOrders.jsx');
  const render = (component, props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(component, props)));
  const order = {
    id: 'sample', sourceOrderId: 'em-123456', status: 'RECEIVED', totalCards: 2, amount: 2400,
    event: { id: 'event-1', active: true, eventName: 'Garden wedding', totalGuests: 3 },
    organizer: { name: 'Test owner', phone: '255700000000' },
    packageName: 'Basic', package: { price: 1200 }, designs: [],
    designPreferences: { colors: ['Gold'], instructions: 'Use orchids' },
  };
  const queue = render(Queue, { rows: [order] });
  assert.match(queue, /Garden wedding/);
  assert.match(queue, /TZS 2,400/);
  assert.match(queue, /href="\/orders\/sample"/);
  const detail = (changes, canEdit = true) => render(OrderDetails, { order: { ...order, ...changes }, canEdit });
  assert.match(detail({}), /Start designing/);
  assert.match(detail({}), /Use orchids/);
  assert.match(detail({}), /viewevents\/event-1/);
  assert.doesNotMatch(detail({}, false), /Start designing/);
  assert.match(detail({ status: 'DESIGNING' }), /Upload version 1/);
  const designs = [{ version: 2 }, { version: 1 }];
  assert.match(detail({ status: 'DESIGN_READY', designs }), /Submit version 2 for approval/);
  const revised = detail({ status: 'CHANGES_REQUESTED', designs: [{ version: 1, revisionNote: 'Please use navy' }] });
  assert.match(revised, /Please use navy/);
  assert.match(detail({ status: 'APPROVED', designs: [{ version: 2, approvedAt: '2030-01-31' }] }), /Customer approved version 2/);
  const locked = detail({ status: 'AWAITING_APPROVAL', designs });
  assert.match(locked, /Sending is locked/);
  assert.doesNotMatch(locked, /Upload version|Generate invitations/);
});
