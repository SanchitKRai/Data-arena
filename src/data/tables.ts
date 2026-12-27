export const tables = [
  [
    ['Tea', 'North', 4, 3],
    ['Rice', 'South', 2, 8],
    ['Tea', 'South', 6, 3],
    ['Oil', 'North', 1, 9],
    ['Rice', 'North', 3, 8],
  ],
  [
    ['Oil', 'South', 5, 7],
    ['Cocoa', 'West', 3, 2],
    ['Cocoa', 'North', 1, 2],
    ['Oil', 'West', 2, 7],
    ['Rice', 'South', 7, 4],
  ],
].map((rows) =>
  rows.map(([item, region, units, price]) => ({ item, region, units, price })),
)
// Output rows use the specified column order. Only explicitly sorted tasks require row order.
export const tasks: [string, string, string, string, boolean?][] = [
  [
    'High volume',
    'Return item and units for rows with at least 4 units.',
    'SELECT item, units FROM dataset WHERE units >= 4',
    "df.loc[df.units>=4,['item','units']]",
  ],
  [
    'Northern orders',
    'Return item and price for rows in North.',
    "SELECT item, price FROM dataset WHERE region='North'",
    "df.loc[df.region=='North',['item','price']]",
  ],
  [
    'Line revenue',
    'Return item and revenue (units times price) for each row.',
    'SELECT item, units*price AS revenue FROM dataset',
    "df.assign(revenue=df.units*df.price)[['item','revenue']]",
  ],
  [
    'Small orders',
    'Return region and units where units are between 2 and 4 inclusive.',
    'SELECT region, units FROM dataset WHERE units BETWEEN 2 AND 4',
    "df.loc[df.units.between(2,4),['region','units']]",
  ],
  [
    'Product list',
    'Return one column of unique items in alphabetical order.',
    'SELECT DISTINCT item FROM dataset ORDER BY item',
    "df[['item']].drop_duplicates().sort_values('item')",
    true,
  ],
  [
    'Largest orders',
    'Return item and units for the two largest orders by units, highest first.',
    'SELECT item, units FROM dataset ORDER BY units DESC LIMIT 2',
    "df.nlargest(2,'units')[['item','units']]",
    true,
  ],
  [
    'Regional volume',
    'Return region and total units per region.',
    'SELECT region, SUM(units) AS qty FROM dataset GROUP BY region',
    "df.groupby('region',as_index=False).units.sum()",
  ],
  [
    'Product frequency',
    'Return item and number of rows per item.',
    'SELECT item, COUNT(*) AS qty FROM dataset GROUP BY item',
    "df.groupby('item',as_index=False).size()",
  ],
  [
    'Regional peak',
    'Return region and maximum price per region.',
    'SELECT region, MAX(price) AS peak FROM dataset GROUP BY region',
    "df.groupby('region',as_index=False).price.max()",
  ],
  [
    'Revenue ranking',
    'Return item and total revenue per item, highest revenue first.',
    'SELECT item, SUM(units*price) AS revenue FROM dataset GROUP BY item ORDER BY revenue DESC',
    "df.assign(revenue=df.units*df.price).groupby('item',as_index=False).revenue.sum().sort_values('revenue',ascending=False)",
    true,
  ],
  [
    'Repeat products',
    'Return only the item names appearing in more than one order, one row per item.',
    'SELECT item FROM dataset GROUP BY item HAVING COUNT(*) > 1',
    "df.loc[df.item.duplicated(keep=False),['item']].drop_duplicates()",
  ],
  [
    'Low price orders',
    'For prices below 8, return item and minimum units per item.',
    'SELECT item, MIN(units) AS lowest FROM dataset WHERE price < 8 GROUP BY item',
    "df[df.price<8].groupby('item',as_index=False).units.min()",
  ],
]
