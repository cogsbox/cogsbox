import { initTRPC } from '@trpc/server';
import { createTRPCClient } from '@trpc/client';
import { createTrpcValidationLink } from 'cogsbox-state/trpc';
const t = initTRPC.create();
const router = t.router({ save: t.procedure.mutation(() => true) });
createTRPCClient<typeof router>({
  links: [
    createTrpcValidationLink<typeof router>({
      stateKey: (procedure) => (procedure === 'save' ? 'profile' : undefined),
    }),
  ],
});
