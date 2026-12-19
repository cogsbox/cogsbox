export interface BasicTestState {
  counter: number;
  message: string;
  isToggled: boolean;
  user: {
    name: string;
    details: {
      age: number;
      isAdmin: boolean;
    };
  };
  items: string[];
  tasks: { id: number; text: string }[];
}

// Function to get a fresh initial state for basic tests
export const getBasicInitialState = (): BasicTestState => ({
  counter: 0,
  message: 'hello',
  isToggled: false,
  user: {
    name: 'Alice',
    details: {
      age: 30,
      isAdmin: false,
    },
  },
  items: ['a', 'b', 'c'],
  tasks: [
    { id: 1, text: 'Task 1' },
    { id: 2, text: 'Task 2' },
  ],
});

// A more complex data structure for better testing
export interface Product {
  id: string;
  name: string;
  category: 'electronics' | 'books' | 'apparel';
  price: number;
  inStock: boolean;
}
export interface AdvancedTestState {
  products: Product[];
}
export const getInitialState = (): AdvancedTestState => ({
  products: [
    {
      id: 'p1',
      name: 'Laptop',
      category: 'electronics',
      price: 1200,
      inStock: true,
    },
    {
      id: 'p2',
      name: 'T-Shirt',
      category: 'apparel',
      price: 25,
      inStock: true,
    },
    {
      id: 'p3',
      name: 'The Great Gatsby',
      category: 'books',
      price: 15,
      inStock: false,
    },
    {
      id: 'p4',
      name: 'Headphones',
      category: 'electronics',
      price: 150,
      inStock: true,
    },
    { id: 'p5', name: 'Jeans', category: 'apparel', price: 80, inStock: false },
    { id: 'p6', name: 'Dune', category: 'books', price: 20, inStock: true },
    {
      id: 'p7',
      name: 'Keyboard',
      category: 'electronics',
      price: 75,
      inStock: true,
    },
  ],
});
export interface ItemProperty {
  itemcatprop_id: string; // The key we will find with
  name: string;
  value: string | number;
}

export interface ItemInstance {
  id: string;
  instance_name: string;
  properties: ItemProperty[];
}

export interface ComplexAppState {
  itemInstances: ItemInstance[];
}

// And a function to get the initial state for this new shape
export const getComplexInitialState = (): ComplexAppState => ({
  itemInstances: [
    {
      id: 'inst-1',
      instance_name: 'First Instance',
      properties: [
        { itemcatprop_id: 'prop-a', name: 'Color', value: 'Red' },
        { itemcatprop_id: 'prop-b', name: 'Size', value: 10 },
        { itemcatprop_id: 'prop-c', name: 'Material', value: 'Wood' },
      ],
    },
    {
      id: 'inst-2',
      instance_name: 'Second Instance',
      properties: [
        { itemcatprop_id: 'prop-a', name: 'Color', value: 'Blue' },
        { itemcatprop_id: 'prop-d', name: 'Weight', value: 25 },
      ],
    },
  ],
});
export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customerName: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  items: OrderItem[];
  total: number;
}

export interface OrdersTestState {
  orders: Order[];
}

// Add this function near other initial state functions
export const getOrdersInitialState = (): OrdersTestState => ({
  orders: [
    {
      id: 'order-1',
      customerName: 'Alice',
      status: 'completed',
      total: 125,
      items: [
        { id: 'item-1', name: 'Laptop', quantity: 1, price: 100 },
        { id: 'item-2', name: 'Mouse', quantity: 2, price: 12.5 },
      ],
    },
    {
      id: 'order-2',
      customerName: 'Bob',
      status: 'pending',
      total: 75,
      items: [
        { id: 'item-3', name: 'Book', quantity: 3, price: 15 },
        { id: 'item-4', name: 'Pen', quantity: 5, price: 6 },
      ],
    },
    {
      id: 'order-3',
      customerName: 'Charlie',
      status: 'processing',
      total: 200,
      items: [
        { id: 'item-5', name: 'Monitor', quantity: 1, price: 150 },
        { id: 'item-6', name: 'Keyboard', quantity: 1, price: 50 },
      ],
    },
    {
      id: 'order-4',
      customerName: 'Diana',
      status: 'completed',
      total: 90,
      items: [
        { id: 'item-7', name: 'Headphones', quantity: 1, price: 60 },
        { id: 'item-8', name: 'Cable', quantity: 3, price: 10 },
      ],
    },
  ],
});
