import { expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createCogsState } from '../../src/CogsState';

it('updates the correct row on the first click after changing sort order', async () => {
  const user = userEvent.setup();
  const { useCogsState } = createCogsState({
    inventory: {
      products: [
        { name: 'Keyboard', price: 75, stock: false },
        { name: 'Dune', price: 20, stock: true },
        { name: 'Headphones', price: 150, stock: true },
      ],
    },
  });
  function Inventory({ direction }: { direction: number }) {
    return useCogsState('inventory')
      .products.$sort((a, b) => direction * (a.price - b.price))
      .$list((product) => (
        <button aria-pressed={product.stock.$get()} onClick={() => product.stock.$toggle()}>
          {product.name.$get()}
        </button>
      ));
  }
  const view = render(<Inventory direction={1} />, { reactStrictMode: true });
  expect(screen.getAllByRole('button')[0]).toHaveTextContent('Dune');
  await act(async () => view.rerender(<Inventory direction={-1} />));
  expect(screen.getAllByRole('button')[2]).toHaveTextContent('Dune');
  const dune = () => screen.getByRole('button', { name: 'Dune' });
  await user.click(dune());
  await waitFor(() => expect(dune()).toHaveAttribute('aria-pressed', 'false'));
  expect(screen.getByRole('button', { name: 'Headphones' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await user.click(dune());
  await waitFor(() => expect(dune()).toHaveAttribute('aria-pressed', 'true'));
});
