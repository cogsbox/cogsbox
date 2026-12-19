import { createCogsState } from 'cogsbox-state';
const { useCogsState } = createCogsState({ user: { name: 'Ada' } });
const name: string = useCogsState('user').name.$get();
// @ts-expect-error the name must be a string
useCogsState('user').name.$update(42);
export { name };
