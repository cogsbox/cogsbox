import { describe, it, expect } from 'vitest';
import { createRef } from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { createCogsState } from '../../src/CogsState';

// Test state with nested arrays - both levels have 'active' property with opposite meanings
const { useCogsState } = createCogsState({
  testState: {
    categories: [
      {
        name: 'Fruits',
        active: true,
        items: [
          { name: 'apple', active: false },
          { name: 'banana', active: true },
          { name: 'orange', active: false },
        ],
      },
      {
        name: 'Vegetables',
        active: false,
        items: [
          { name: 'carrot', active: true },
          { name: 'lettuce', active: false },
        ],
      },
      {
        name: 'Dairy',
        active: true,
        items: [
          { name: 'milk', active: true },
          { name: 'cheese', active: false },
          { name: 'yogurt', active: true },
        ],
      },
    ],
  },
});

describe('nested list with conflicting filter properties', () => {
  it('should apply filters correctly to each level despite same property name', () => {
    const TestComponent = () => {
      const state = useCogsState('testState');

      // Filter categories where active === true
      const activeCategories = state.categories.$filter((cat) => cat.active === true);

      return (
        <div>
          {activeCategories.$list((category, catIndex) => (
            <div key={catIndex} data-testid={`category-${catIndex}`}>
              <h3>{category.name.$get()}</h3>
              {/* Filter items where active === false (opposite of category filter!) */}
              {category.items
                .$filter((item) => item.active === false)
                .$list((item, itemIndex) => (
                  <div key={itemIndex} data-testid={`cat-${catIndex}-item-${itemIndex}`}>
                    {item.name.$get()}
                  </div>
                ))}
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);

    // Should only show 2 active categories (Fruits and Dairy, NOT Vegetables)
    expect(screen.getByTestId('category-0')).toHaveTextContent('Fruits');
    expect(screen.getByTestId('category-1')).toHaveTextContent('Dairy');
    expect(screen.queryByText('Vegetables')).not.toBeInTheDocument();

    // CRITICAL TEST:
    // Fruits category should show ONLY items where active === false (apple and orange)
    // If the category filter was wrongly applied here, it would show banana instead!
    expect(screen.getByTestId('cat-0-item-0')).toHaveTextContent('apple');
    expect(screen.getByTestId('cat-0-item-1')).toHaveTextContent('orange');
    expect(screen.queryByText('banana')).not.toBeInTheDocument(); // banana.active === true, should be filtered out

    // Dairy category should show ONLY items where active === false (cheese only)
    // If the category filter was wrongly applied, it would show milk and yogurt instead!
    expect(screen.getByTestId('cat-1-item-0')).toHaveTextContent('cheese');
    expect(screen.queryByText('milk')).not.toBeInTheDocument(); // milk.active === true, should be filtered out
    expect(screen.queryByText('yogurt')).not.toBeInTheDocument(); // yogurt.active === true, should be filtered out
  });

  it('should update list rendering when pushing new items', async () => {
    const TestComponent = () => {
      const state = useCogsState('testState', { reactiveType: 'none' });
      const activeCategories = state.categories.$filter((cat) => cat.active === true);

      const addSnacks = () => {
        state.categories.$insert({
          name: 'Snacks',
          active: true,
          items: [
            { name: 'chips', active: false },
            { name: 'nuts', active: true },
          ],
        });
      };
      return (
        <div>
          <button onClick={addSnacks}>Add snacks</button>
          {activeCategories.$list((category, catIndex) => (
            <div key={catIndex} data-testid={`category-${catIndex}`}>
              <h3>{category.name.$get()}</h3>
              <div data-testid={`inactive-items-${catIndex}`}>
                {category.items.$filter((item) => item.active === false).$get().length}
              </div>
            </div>
          ))}
        </div>
      );
    };

    render(<TestComponent />);

    expect(screen.queryByText('Snacks')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add snacks' }));
    expect(await screen.findByTestId('category-2')).toHaveTextContent('Snacks');

    expect(screen.getByTestId('inactive-items-0')).toHaveTextContent('2');
    expect(screen.getByTestId('inactive-items-1')).toHaveTextContent('1');
    expect(screen.getByTestId('inactive-items-2')).toHaveTextContent('1');
  });
});

it('keeps the source order when rendering and editing a sorted list', async () => {
  const { useCogsState } = createCogsState({
    catalog: {
      products: [
        { name: 'Keyboard', price: 75 },
        { name: 'Dune', price: 20 },
      ],
    },
  });

  function Products() {
    const { products } = useCogsState('catalog');
    return (
      <>
        <output>
          {products
            .$get()
            .map((p) => p.name + '=' + p.price)
            .join(',')}
        </output>
        {products
          .$sort((a, b) => a.price - b.price)
          .$list((product) => (
            <button onClick={() => product.price.$update(90)}>{product.name.$get()}</button>
          ))}
      </>
    );
  }

  const view = render(<Products />);
  const first = view.getAllByRole('button')[0]!;
  expect(first).toHaveTextContent('Dune');
  fireEvent.click(first);
  await waitFor(() => {
    expect(view.getByRole('status')).toHaveTextContent('Keyboard=75,Dune=90');
    expect(view.getAllByRole('button')[0]).toHaveTextContent('Keyboard');
  });
  view.unmount();
});

it('passes a row ref through and detaches it when unmounted', () => {
  const ref = createRef<HTMLTableRowElement>();
  const { useCogsState } = createCogsState({ rowsForRef: [{ name: 'First' }] });
  function Table() {
    const rows = useCogsState('rowsForRef');
    return (
      <table>
        <tbody>
          {rows.$list((row) => (
            <tr ref={ref}>
              <td>{row.name.$get()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const view = render(<Table />);
  expect(ref.current).toBe(view.getByRole('row'));
  view.unmount();
  expect(ref.current).toBeNull();
});
