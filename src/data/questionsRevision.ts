import type { Question } from '../types';

export const REVISION_QUESTIONS: Question[] = [
  // ----------------------------------------------------
  // PYTHON TOPICS
  // ----------------------------------------------------
  {
    id: 'py-01',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'List comprehension',
    difficulty: 'Beginner',
    format: 'predict-output',
    prompt: 'What will be the exact output of this list comprehension in Python?',
    codeSnippet: `nums = [1, 2, 3, 4, 5, 6]
evens = [x ** 2 for x in nums if x % 2 == 0]
print(evens)`,
    correctAnswer: ['[4, 16, 36]', '[4,16,36]'],
    hints: [
      'Focus on the `if x % 2 == 0` filter condition first.',
      'Only even numbers from `nums` (2, 4, 6) will be selected.',
      'Square each even number: 2^2, 4^2, 6^2.'
    ],
    feedback: {
      explanation: 'The list comprehension filters for even values (2, 4, 6) using the conditional `x % 2 == 0`, then maps each to its square `x ** 2`, yielding `[4, 16, 36]`.',
      whatWentWellSummary: 'Understood list comprehension syntax and filter ordering.',
      missingSummary: 'Miscalculated squares or misapplied modulo filtering.',
      alternativeApproaches: 'Equivalent to `list(map(lambda x: x**2, filter(lambda x: x % 2 == 0, nums)))`. List comprehensions are generally more readable and faster in CPython.',
      realWorldApplication: 'Feature engineering pipelines frequently use list comprehensions to quickly normalize or transform list fields prior to DataFrame insertion.',
      commonMistakes: [
        'Placing the `if` clause at the start without an `else`',
        'Confusing `**` (exponent) with `*` (multiplication)'
      ]
    }
  },
  {
    id: 'py-02',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'Dictionary and hashing',
    difficulty: 'Intermediate',
    format: 'find-error',
    prompt: 'Identify why the following dictionary assignment raises a `TypeError` in Python.',
    codeSnippet: `data_cache = {}
features = [1.5, 2.8, 3.2]
# Using list as a lookup cache key
data_cache[features] = "Cluster_A"
print(data_cache)`,
    options: [
      { id: 'opt-a', label: 'A', text: 'Lists are mutable and therefore unhashable; dictionary keys must be hashable.' },
      { id: 'opt-b', label: 'B', text: 'Dictionary keys cannot store floating point values.' },
      { id: 'opt-c', label: 'C', text: 'Square brackets cannot be used for dictionary element assignment.' },
      { id: 'opt-d', label: 'D', text: 'The dictionary must be initialized with default keys before assignment.' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'Consider the difference between mutable and immutable types in Python.',
      'A Python dictionary relies on hash tables under the hood.',
      'Keys must implement `__hash__()` and cannot change value over time.'
    ],
    feedback: {
      explanation: 'In Python, dictionary keys must be hashable. Because `list` is mutable, its contents can change and it lacks a valid hash implementation, raising `TypeError: unhashable type: \'list\'`. Convert the list to a `tuple` first (`tuple(features)`).',
      whatWentWellSummary: 'Recognized mutability and the hashing requirements of Python dictionaries.',
      missingSummary: 'Confused data type syntax with hash table constraints.',
      alternativeApproaches: 'Use `tuple(features)` as the key, or serialize to a JSON string or frozen dataclass if composite keys are required.',
      realWorldApplication: 'Memoization and caching model hyperparameters or feature arrays require tuple keys rather than lists or NumPy arrays.',
      commonMistakes: [
        'Assuming any data structure can serve as a dict key',
        'Attempting to use NumPy arrays directly as dictionary keys'
      ]
    }
  },
  {
    id: 'py-03',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'Exception handling',
    difficulty: 'Intermediate',
    format: 'complete-code',
    prompt: 'Fill in the blank keyword to ensure cleanup logic runs regardless of whether an exception occurred during file parsing.',
    codeSnippet: `def parse_log_stream(stream):
    try:
        data = stream.read()
        return process(data)
    except IOError as err:
        log_error(err)
        return None
    ______:
        stream.close()  # Must always execute!`,
    correctAnswer: ['finally', 'finally:'],
    hints: [
      'Think of the 4-part try-except block construct in Python.',
      'Which block is guaranteed to run on both success and error?',
      'The keyword starts with `f`.'
    ],
    feedback: {
      explanation: 'The `finally` block is guaranteed to execute whether an exception was raised, caught, or even if `return` was called inside `try` or `except`. It is standard for resource cleanup.',
      whatWentWellSummary: 'Selected the appropriate resource cleanup clause.',
      missingSummary: 'Confused `else` with `finally` (else only runs if no exception occurred).',
      alternativeApproaches: 'Python context managers (`with stream as s:`) are preferred over manual `try...finally` blocks for automatic file and socket closure.',
      realWorldApplication: 'Database connections and GPU memory sessions must be freed in `finally` blocks to prevent catastrophic resource leaks in batch jobs.',
      commonMistakes: [
        'Using `else` assuming it runs unconditionally',
        'Forgetting that `finally` overrides return values if an explicit return is put inside it'
      ]
    }
  },
  {
    id: 'py-04',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'Compare approaches',
    difficulty: 'Advanced',
    format: 'compare-approaches',
    prompt: 'Compare Approach A (Generator expression with `sum()`) vs Approach B (List comprehension with `sum()`) when processing 10 million integers.',
    codeSnippet: `# Approach A
total_a = sum(x * 2 for x in range(10_000_000))

# Approach B
total_b = sum([x * 2 for x in range(10_000_000)])`,
    options: [
      { id: 'opt-a', label: 'A', text: 'Approach A uses O(1) auxiliary memory because it yields items lazily; Approach B allocates ~80MB+ RAM to store the intermediate list in memory.' },
      { id: 'opt-b', label: 'B', text: 'Approach B is substantially faster and uses less memory because Python optimizes brackets.' },
      { id: 'opt-c', label: 'C', text: 'Both approaches have identical memory footprints because `sum()` immediately exhausts both.' },
      { id: 'opt-d', label: 'D', text: 'Approach A will raise a MemoryError while Approach B will not.' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'Notice the difference between parentheses `(...)` and brackets `[...]`.',
      'One creates a generator iterator; the other constructs a full list in RAM.',
      'How does streaming data one-by-one affect space complexity?'
    ],
    feedback: {
      explanation: 'Approach A uses a generator expression that computes items on demand, maintaining O(1) memory overhead. Approach B builds the entire 10,000,000-element list in RAM before passing it to `sum()`, creating unnecessary memory pressure.',
      whatWentWellSummary: 'Understood lazy evaluation and memory trade-offs in Python data engineering.',
      missingSummary: 'Overlooked the materialization cost of intermediate lists.',
      alternativeApproaches: 'For mathematical sequences, vectorization via NumPy (`np.arange`) or the closed-form formula `n*(n+1)` is orders of magnitude faster.',
      realWorldApplication: 'Streaming gigabyte-sized log files or dataset chunks requires generator pipelines to avoid crashing cloud containers with Out-Of-Memory (OOM) errors.',
      commonMistakes: [
        'Wrapping generator expressions in unnecessary `list()` calls',
        'Assuming list comprehensions are always better than generators'
      ]
    }
  },
  {
    id: 'py-05',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'Lambda and functional programming',
    difficulty: 'Beginner',
    format: 'write-code',
    rubricType: 'python',
    prompt: 'Write a Python function `sort_tuples_by_second(tuples_list)` that sorts a list of (name, score) tuples in descending order of score.',
    codeSnippet: `def sort_tuples_by_second(tuples_list):
    # Complete the function: sort tuples_list by score (second item) descending
    pass

# Quick test check:
print(sort_tuples_by_second([("Alice", 85), ("Bob", 95), ("Charlie", 70)]))`,
    correctAnswer: 'sorted(tuples_list, key=lambda x: x[1], reverse=True)',
    testCases: [
      {
        input: 'sort_tuples_by_second([("Alice", 85), ("Bob", 95), ("Charlie", 70)])',
        expectedOutput: "[('Bob', 95), ('Alice', 85), ('Charlie', 70)]",
        description: 'Sort 3 tuples by score descending'
      },
      {
        input: 'sort_tuples_by_second([("X", 10), ("Y", 50)])',
        expectedOutput: "[('Y', 50), ('X', 10)]",
        description: 'Sort 2 items'
      },
      {
        input: 'sort_tuples_by_second([("P", 100), ("Q", 300), ("R", 200)])',
        expectedOutput: "[('Q', 300), ('R', 200), ('P', 100)]",
        description: 'Sort 3 tuples with different values'
      }
    ],
    rubricKeywords: ['sorted', 'lambda', 'reverse=True', '1'],
    hints: [
      'Use Python\'s built-in `sorted()` function.',
      'Pass a `key=lambda x: x[1]` to extract the score.',
      'Include `reverse=True` for descending order.'
    ],
    feedback: {
      explanation: 'Using `sorted(tuples_list, key=lambda x: x[1], reverse=True)` extracts the second element (index 1) for sorting comparisons and orders them from highest to lowest.',
      whatWentWellSummary: 'Implemented custom sort keys with lambda functions and handled descending ordering.',
      missingSummary: 'Forgot `reverse=True` or indexed the tuple with index 0 instead of 1.',
      alternativeApproaches: '`from operator import itemgetter; sorted(tuples_list, key=itemgetter(1), reverse=True)` is slightly faster in standard Python loops.',
      realWorldApplication: 'Sorting model leaderboards, customer engagement scores, and recommendation rank lists.',
      commonMistakes: [
        'Mutating with `.sort()` without returning the object',
        'Sorting in ascending order instead of descending'
      ],
      correctedCode: `def sort_tuples_by_second(tuples_list):
    return sorted(tuples_list, key=lambda x: x[1], reverse=True)`
    }
  },

  // ----------------------------------------------------
  // NUMPY TOPICS
  // ----------------------------------------------------
  {
    id: 'np-01',
    domain: 'NumPy',
    topic: 'NumPy',
    subtopic: 'Broadcasting',
    difficulty: 'Intermediate',
    format: 'predict-output',
    prompt: 'Predict the shape of the resulting array after broadcasting arrays A and B together.',
    codeSnippet: `import numpy as np
A = np.ones((4, 1, 6))
B = np.zeros((3, 6))
C = A + B
print(C.shape)`,
    correctAnswer: ['(4, 3, 6)', '(4,3,6)'],
    hints: [
      'NumPy broadcasting rules compare dimensions from right to left (trailing to leading).',
      'For the last dimension: 6 and 6 are equal (valid).',
      'For the middle dimension: 1 and 3 broadcast to 3. For the first dimension: 4 and 1 (implicit) broadcast to 4.'
    ],
    feedback: {
      explanation: 'NumPy aligns shapes from right to left: Dimension 3 is 6 and 6 -> 6. Dimension 2 is 1 and 3 -> 3. Dimension 1 is 4 and (pre-pended 1) -> 4. Resulting shape is (4, 3, 6).',
      whatWentWellSummary: 'Correctly applied NumPy trailing-dimension broadcasting rules.',
      missingSummary: 'Evaluated shapes from left to right instead of right to left.',
      alternativeApproaches: 'Explicitly expanding dims with `B[:, np.newaxis, :]` before operations makes intentions clear in production code.',
      realWorldApplication: 'Broadcasting weights across multi-channel image batches or applying mean/std normalizations across feature dimensions.',
      commonMistakes: [
        'Attempting to broadcast dimensions that are neither equal nor 1 (e.g. 4 and 3)',
        'Thinking arrays must have the exact same shape for arithmetic'
      ]
    }
  },
  {
    id: 'np-02',
    domain: 'NumPy',
    topic: 'NumPy',
    subtopic: 'Vectorization vs Loops',
    difficulty: 'Intermediate',
    format: 'explain-concept',
    rubricType: 'numpy',
    prompt: 'Why is vectorized array arithmetic in NumPy dramatically faster than a standard Python `for` loop over a list of numbers?',
    rubricKeywords: ['c', 'contiguous', 'memory', 'type check', 'overhead', 'simd', 'compiled'],
    correctAnswer: 'vectorization',
    hints: [
      'Consider what language NumPy internals are written in (C/Fortran).',
      'What happens to type checking inside a Python loop vs a NumPy array?',
      'Consider memory layout: homogeneous contiguous memory vs pointers.'
    ],
    feedback: {
      explanation: 'NumPy arrays store elements in contiguous, homogeneous memory blocks of a single C data type. Vectorized operations run pre-compiled C/Fortran code and SIMD CPU vector instructions, completely bypassing Python runtime type checking, dynamic method dispatch, and object pointer dereferencing for every iteration.',
      whatWentWellSummary: 'Articulated low-level C compilation, contiguous memory layout, and elimination of dynamic type checking.',
      missingSummary: 'Failed to mention contiguous memory blocks or Python dynamic interpretation overhead.',
      alternativeApproaches: 'When custom non-vectorizable logic is required, tools like Numba (`@njit`) or Cython can compile Python loops down to native C speed.',
      realWorldApplication: 'Processing high-frequency market ticks, audio signals, and training deep learning tensor layers.',
      commonMistakes: [
        'Assuming vectorization just hides a Python loop',
        'Creating NumPy arrays inside a loop repeatedly'
      ]
    }
  },
  {
    id: 'np-03',
    domain: 'NumPy',
    topic: 'NumPy',
    subtopic: 'Indexing and Slicing',
    difficulty: 'Beginner',
    format: 'mcq',
    prompt: 'Given a 2D NumPy array `arr = np.array([[10, 20, 30], [40, 50, 60], [70, 80, 90]])`, which expression extracts the central element `50`?',
    options: [
      { id: 'opt-a', label: 'A', text: 'arr[1, 1]' },
      { id: 'opt-b', label: 'B', text: 'arr[2, 2]' },
      { id: 'opt-c', label: 'C', text: 'arr[1][2]' },
      { id: 'opt-d', label: 'D', text: 'arr[:, 1]' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'NumPy arrays are 0-indexed.',
      'Row 0 is [10, 20, 30], Row 1 is [40, 50, 60].',
      'Column 0 is 40, Column 1 is 50.'
    ],
    feedback: {
      explanation: 'With 0-based indexing, the second row is index 1 and the second column is index 1. In NumPy, multidimensional indexing uses tuple syntax `arr[1, 1]`.',
      whatWentWellSummary: 'Correctly navigated 0-indexed multidimensional coordinates.',
      missingSummary: 'Used 1-based coordinates or confused row and column indices.',
      alternativeApproaches: '`arr[1, 1]` is preferred over chained `arr[1][1]` because chained indexing creates an unnecessary temporary array view.',
      realWorldApplication: 'Kernel convolution, image pixel extraction, and spatial grid analysis.',
      commonMistakes: [
        'Using 1-based indexing common in R or MATLAB',
        'Chaining index brackets `arr[row][col]` rather than tuple slice `arr[row, col]`'
      ]
    }
  },

  // ----------------------------------------------------
  // PANDAS TOPICS
  // ----------------------------------------------------
  {
    id: 'pd-01',
    domain: 'Pandas',
    topic: 'Pandas',
    subtopic: 'Missing values and imputation',
    difficulty: 'Intermediate',
    format: 'find-error',
    prompt: 'Find the bug in this code intended to fill missing values in column "age" with the median age in-place.',
    codeSnippet: `import pandas as pd
df = pd.DataFrame({'age': [25, None, 45, 30, None]})
# Buggy line below:
df['age'] = df['age'].dropna().median()`,
    options: [
      { id: 'opt-a', label: 'A', text: 'It overwrites the entire column with a single scalar value instead of calling `.fillna()`.' },
      { id: 'opt-b', label: 'B', text: '`.median()` cannot be computed on numeric Series.' },
      { id: 'opt-c', label: 'C', text: 'Pandas does not allow assigning None to DataFrames.' },
      { id: 'opt-d', label: 'D', text: 'DataFrames must be indexed with loc before missing value checks.' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'What does `df[\'age\'].dropna().median()` return? A Series or a single number?',
      'Assigning a single float to `df[\'age\']` broadcasts that number to every row.',
      'Which Pandas method is designed to replace only NaN values?'
    ],
    feedback: {
      explanation: 'Evaluating `df[\'age\'].dropna().median()` computes a single scalar (e.g. 30.0). Assigning this scalar directly to `df[\'age\']` overwrites all valid values with 30.0! The correct method is `df[\'age\'] = df[\'age\'].fillna(df[\'age\'].median())`.',
      whatWentWellSummary: 'Spotted destructive scalar assignment over existing column series.',
      missingSummary: 'Overlooked that direct assignment broadcasts scalar across all indices.',
      alternativeApproaches: '`df[\'age\'].fillna(df[\'age\'].median(), inplace=True)` or scikit-learn `SimpleImputer(strategy="median")`.',
      realWorldApplication: 'Data preprocessing scripts that silently overwrite genuine survey ages with a single constant corrupt downstream models.',
      commonMistakes: [
        'Assigning aggregated scalars directly to DataFrame columns',
        'Confusing `dropna()` (drops rows) with `fillna()` (replaces values)'
      ]
    }
  },
  {
    id: 'pd-02',
    domain: 'Pandas',
    topic: 'Pandas',
    subtopic: 'GroupBy and Aggregation',
    difficulty: 'Intermediate',
    format: 'write-code',
    rubricType: 'pandas',
    prompt: 'Assign the mean purchase amount per category to result as a Series indexed by category, sorted highest mean first.',
    datasetInfo: {
      name: 'df (In-memory Pandas DataFrame)',
      columns: ['category (object)', 'purchase_amount (int64)'],
      sampleRows: [
        { category: 'A', purchase_amount: 100 },
        { category: 'B', purchase_amount: 200 },
        { category: 'A', purchase_amount: 300 },
        { category: 'C', purchase_amount: 150 },
        { category: 'B', purchase_amount: 250 }
      ],
      expectedSummary: 'B: 225.0, A: 200.0, C: 150.0 (Sorted descending)'
    },
    codeSnippet: `import pandas as pd

df = pd.DataFrame({
    "category": ["A", "B", "A", "C", "B"],
    "purchase_amount": [100, 200, 300, 150, 250]
})

# Calculate the mean purchase amount grouped by category in descending order.
# Assign the aggregated Series or DataFrame to \`result\`:
result = None

print(result)`,
    correctAnswer: 'df.groupby("category")["purchase_amount"].mean().sort_values(ascending=False)',
    testCases: [
      {
        input: 'list(result.index)',
        expectedOutput: "['B', 'A', 'C']",
        description: 'Verify categories are sorted descending by mean purchase amount'
      },
      {
        input: '[round(float(result.squeeze()[\'B\']), 1), round(float(result.squeeze()[\'A\']), 1), round(float(result.squeeze()[\'C\']), 1)]',
        expectedOutput: '[225.0, 200.0, 150.0]',
        description: 'Verify exact mean values: B=225.0, A=200.0, C=150.0'
      }
    ],
    rubricKeywords: ['groupby', 'purchase_amount', 'mean', 'sort_values', 'ascending=False'],
    hints: [
      'Group by category using `df.groupby("category")`.',
      'Select the target numeric column `["purchase_amount"]` and apply `.mean()`.',
      'Chain `.sort_values(ascending=False)` for descending sort.'
    ],
    feedback: {
      explanation: '`df.groupby("category")["purchase_amount"].mean().sort_values(ascending=False)` groups rows by category, isolates the purchase_amount column, aggregates using mean, and sorts from highest average to lowest.',
      whatWentWellSummary: 'Chained groupby, target column slicing, aggregation, and descending sort correctly.',
      missingSummary: 'Forgot `ascending=False` or did not isolate the numeric column.',
      alternativeApproaches: '`df.groupby("category").agg(mean_purchase=("purchase_amount", "mean")).sort_values("mean_purchase", ascending=False)` produces a named column DataFrame.',
      realWorldApplication: 'Category performance analysis, average order value (AOV) dashboards, and cohort revenue breakdowns.',
      commonMistakes: [
        'Sorting by index instead of sorting values',
        'Grouping by the numeric column instead of category'
      ],
      correctedCode: `import pandas as pd

df = pd.DataFrame({
    "category": ["A", "B", "A", "C", "B"],
    "purchase_amount": [100, 200, 300, 150, 250]
})

result = df.groupby('category')['purchase_amount'].mean().sort_values(ascending=False)
print(result)`
    }
  },
  {
    id: 'pd-03',
    domain: 'Pandas',
    topic: 'Pandas',
    subtopic: 'Merge vs Concat',
    difficulty: 'Beginner',
    format: 'mcq',
    prompt: 'Which Pandas function performs a relational database-style JOIN based on shared key columns?',
    options: [
      { id: 'opt-a', label: 'A', text: 'pd.merge(df1, df2, on="key")' },
      { id: 'opt-b', label: 'B', text: 'pd.concat([df1, df2], axis=0)' },
      { id: 'opt-c', label: 'C', text: 'df1.append(df2)' },
      { id: 'opt-d', label: 'D', text: 'df1.stack(df2)' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'Think SQL `JOIN` equivalent.',
      '`pd.concat` stacks along an axis (union/stacking).',
      '`pd.merge` connects DataFrames based on keys.'
    ],
    feedback: {
      explanation: '`pd.merge()` is the primary Pandas tool for relational operations (INNER, LEFT, RIGHT, OUTER joins) on specified key columns.',
      whatWentWellSummary: 'Accurately differentiated relational joining (`merge`) from axis concatenation (`concat`).',
      missingSummary: 'Confused stacking operations with relational key joins.',
      alternativeApproaches: '`df1.join(df2)` can be used when joining directly on the DataFrame indices.',
      realWorldApplication: 'Joining customer demographic tables with daily transaction records in data warehouses.',
      commonMistakes: [
        'Using `concat` when key matching is required, causing mismatched rows',
        'Not handling duplicate keys prior to merging, creating an accidental Cartesian explosion'
      ]
    }
  },

  // ----------------------------------------------------
  // DATA VISUALIZATION TOPICS
  // ----------------------------------------------------
  {
    id: 'viz-01',
    domain: 'Visualization',
    topic: 'Visualization',
    subtopic: 'Selecting appropriate charts',
    difficulty: 'Beginner',
    format: 'mcq',
    prompt: 'You need to display the distribution, median, quartiles, and potential outliers of salary across 6 company departments. Which chart is most suitable?',
    options: [
      { id: 'opt-a', label: 'A', text: 'Box Plot (or Violin Plot)' },
      { id: 'opt-b', label: 'B', text: 'Pie Chart' },
      { id: 'opt-c', label: 'C', text: 'Stacked Bar Chart' },
      { id: 'opt-d', label: 'D', text: 'Scatter Plot without axes' }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'The requirement mentions quartiles, median, and outlier detection.',
      'Which plot has "whiskers" showing the interquartile range (IQR)?',
      'It visualizes 5-number summaries effectively.'
    ],
    feedback: {
      explanation: 'A Box Plot (or Violin Plot) clearly depicts the 5-number summary: minimum, Q1 (25th percentile), median (50th percentile), Q3 (75th percentile), and maximum, with outliers plotted as individual points beyond 1.5 * IQR.',
      whatWentWellSummary: 'Selected the industry-standard distribution and outlier visualization.',
      missingSummary: 'Selected a chart that only shows totals or parts of a whole.',
      alternativeApproaches: 'Violin plots with overlaid box plots provide the added benefit of showing full probability density distribution.',
      realWorldApplication: 'Evaluating compensation equity, medical lab test variance across patient demographics, and model residual distributions.',
      commonMistakes: [
        'Using bar charts of means which hide extreme skew and bimodal distributions ("Dynamite plots")',
        'Using pie charts for distributions'
      ]
    }
  },
  {
    id: 'viz-02',
    domain: 'Visualization',
    topic: 'Visualization',
    subtopic: 'Correlation and Heatmaps',
    difficulty: 'Intermediate',
    format: 'predict-output',
    prompt: 'In a Seaborn correlation heatmap (`sns.heatmap(df.corr(), annot=True)`), for numeric columns with nonzero variance and sufficient data, what value is expected to appear along the main diagonal from top-left to bottom-right?',
    correctAnswer: ['1', '1.0', '1.00'],
    hints: [
      'What is the correlation of any feature with itself? (e.g. Pearson correlation between X and X)',
      'Cov(X, X) / (Std(X) * Std(X)) = Var(X) / Var(X).',
      'The value is an integer or float representing perfect positive correlation.'
    ],
    feedback: {
      explanation: 'Any variable is perfectly correlated with itself, so `r(X, X) = 1.0`. Therefore, the diagonal of any correlation matrix is always 1.0.',
      whatWentWellSummary: 'Understood correlation matrix symmetry and self-correlation identity.',
      missingSummary: 'Confused self-correlation with covariance or zero correlation.',
      alternativeApproaches: 'In production EDA, masking the upper triangle (`mask = np.triu(np.ones_like(corr, dtype=bool))`) reduces visual clutter.',
      realWorldApplication: 'Multicollinearity inspection before training linear regression or generalized additive models.',
      commonMistakes: [
        'Retaining redundant upper and lower triangles in client presentation slides',
        'Confusing correlation with causation'
      ]
    }
  },
  {
    id: 'viz-03',
    domain: 'Visualization',
    topic: 'Visualization',
    subtopic: 'Identifying misleading visualizations',
    difficulty: 'Intermediate',
    format: 'explain-concept',
    rubricType: 'visualization',
    prompt: 'Explain why truncating the Y-axis (starting at a value like 85% instead of 0%) on a bar chart can be misleading to executive stakeholders.',
    rubricKeywords: ['truncate', 'baseline', 'zero', 'proportional', 'distort', 'exaggerate', 'height', 'visual', 'perception', 'line chart'],
    correctAnswer: 'misleading axis',
    hints: [
      'How does the human eye interpret bar charts? (By length/height from the baseline).',
      'If Option A is 90% and Option B is 95%, what does it look like if the axis starts at 85%?',
      'Does it exaggerate differences?'
    ],
    feedback: {
      explanation: 'In bar charts, humans perceive differences via the physical height or area of the bars. Truncating the Y-axis baseline to a non-zero origin (e.g., 85%) visually exaggerates minor differences (a 5% gap can visually appear 3x or 4x larger), creating artificial panic or false triumph.',
      whatWentWellSummary: 'Articulated visual perception of bar height, baseline scaling, and cognitive distortion of differences.',
      missingSummary: 'Failed to mention that bar charts rely on proportional length from zero.',
      alternativeApproaches: 'For continuous trend tracking where variation is small (e.g. stock prices or body temperature), use a Line Chart with explicit axis labels instead of a bar chart.',
      realWorldApplication: 'Executive dashboards, financial earnings releases, and scientific presentations where honest representation of variance is mandatory.',
      commonMistakes: [
        'Applying bar charts with non-zero baselines',
        'Using 3D charts with perspective distortion'
      ]
    }
  },
  {
    id: 'py-06',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'OOP fundamentals',
    difficulty: 'Intermediate',
    format: 'predict-output',
    prompt: 'Predict the exact output of this object-oriented Python code regarding class vs instance variables.',
    codeSnippet: `class ModelRegistry:
    active_models = []  # Class-level attribute

    def __init__(self, name):
        self.name = name

m1 = ModelRegistry("XGBoost")
m2 = ModelRegistry("RandomForest")
m1.active_models.append("LightGBM")
print(len(m2.active_models))`,
    correctAnswer: ['1'],
    hints: [
      'Notice that `active_models = []` is defined on the class body, not inside `__init__`.',
      'Is `active_models` shared across all instances, or unique to `self`?',
      'Since it is a class variable, modifying it via `m1` mutates the shared list.'
    ],
    feedback: {
      explanation: 'Attributes defined directly in the class body are class variables shared across all instances. Appending to `m1.active_models` modifies the shared list, so `m2.active_models` also sees the addition of "LightGBM", giving length 1.',
      whatWentWellSummary: 'Understood shared class attribute state vs instance attribute scope.',
      missingSummary: 'Thought instance variables were created automatically, expecting 0.',
      alternativeApproaches: 'To give each instance its own independent list, initialize it inside `__init__`: `self.active_models = []`.',
      realWorldApplication: 'Accidental mutable class variables in PyTorch/TensorFlow wrapper classes can cause cross-session data leakage and memory retention bugs.',
      commonMistakes: [
        'Defining mutable default arguments or class attributes intended to be per-instance',
        'Confusing `self.attr` with `ClassName.attr`'
      ]
    }
  },
  {
    id: 'py-07',
    domain: 'Python',
    topic: 'Python',
    subtopic: 'Map, filter and zip',
    difficulty: 'Beginner',
    format: 'predict-output',
    prompt: 'What is the output length of `list(zip(keys, values))` when the input lists have unequal lengths?',
    codeSnippet: `keys = ['id', 'name', 'score', 'date']  # length 4
values = [101, 'Alice', 94.5]           # length 3
pairs = list(zip(keys, values))
print(len(pairs))`,
    correctAnswer: ['3'],
    hints: [
      'Python\'s built-in `zip()` stops when the shortest iterable is exhausted.',
      'Length of keys is 4; length of values is 3.',
      'Which one is shorter?'
    ],
    feedback: {
      explanation: 'Built-in `zip()` stops iteration as soon as the shortest input iterable runs out of elements. Therefore, `len(pairs)` is 3.',
      whatWentWellSummary: 'Recognized shortest-iterable termination rule of `zip()`.',
      missingSummary: 'Expected zip to pad with None or raise an IndexError.',
      alternativeApproaches: 'To pad shorter iterables with placeholder values (e.g. None), use `itertools.zip_longest(keys, values, fillvalue=None)`. In Python 3.10+, pass `strict=True` to raise a ValueError if lengths differ.',
      realWorldApplication: 'Pairing column headers with CSV row values during streaming ETL ingestion.',
      commonMistakes: [
        'Assuming zip() pads missing values with None automatically',
        'Not using zip(..., strict=True) when length parity is a required contract'
      ]
    }
  },
  {
    id: 'np-04',
    domain: 'NumPy',
    topic: 'NumPy',
    subtopic: 'Reshaping',
    difficulty: 'Beginner',
    format: 'predict-output',
    prompt: 'What shape does this code print? Give a (rows, columns) tuple.',
    codeSnippet: `import numpy as np
arr = np.arange(12)  # [0, 1, ..., 11]
reshaped = arr.reshape(3, -1)
print(reshaped.shape)`,
    correctAnswer: ['(3, 4)', '(3,4)'],
    hints: [
      'The array has 12 elements total.',
      'The first dimension is fixed at 3.',
      'NumPy automatically infers the `-1` dimension: 12 / 3 = ?'
    ],
    feedback: {
      explanation: 'Passing `-1` instructs NumPy to dynamically calculate the exact dimension size required so that total element count matches (12 / 3 = 4). The resulting shape is `(3, 4)`.',
      whatWentWellSummary: 'Accurately inferred automatic dimension calculation with -1 in NumPy.',
      missingSummary: 'Calculated incorrect dimensions or confused row and column axes.',
      alternativeApproaches: 'Only a single dimension can be specified as `-1` in any reshape operation.',
      realWorldApplication: 'Flattening convolutional feature maps into dense layers (`x.reshape(batch_size, -1)`) in neural network training.',
      commonMistakes: [
        'Attempting to use `-1` for multiple dimensions in a single reshape call',
        'Using dimensions whose product does not divide evenly into the array size'
      ]
    }
  },
  {
    id: 'np-05',
    domain: 'NumPy',
    topic: 'NumPy',
    subtopic: 'Aggregation and NaN handling',
    difficulty: 'Intermediate',
    format: 'predict-output',
    prompt: 'What will `np.mean(arr)` evaluate to when the array contains `np.nan`?',
    codeSnippet: `import numpy as np
arr = np.array([10.0, 20.0, np.nan, 30.0])
result = np.mean(arr)
print(result)`,
    correctAnswer: ['nan'],
    hints: [
      'Standard floating-point IEEE-754 arithmetic propagates NaN.',
      'Any number added to NaN evaluates to NaN.',
      'What function ignores NaN? (`np.nanmean`)'
    ],
    feedback: {
      explanation: 'In NumPy and IEEE-754 floating point arithmetic, standard mathematical operations propagate NaN (`10.0 + NaN = NaN`). To compute the average of only valid numbers (ignoring NaN), use `np.nanmean(arr)`.',
      whatWentWellSummary: 'Understood IEEE NaN propagation in NumPy aggregations.',
      missingSummary: 'Assumed np.mean automatically drops NaN values.',
      alternativeApproaches: 'Use `np.nanmean()`, `np.nanmedian()`, or `np.nansum()` for calculations over missing values.',
      realWorldApplication: 'Sensor telemetry processing where missing data points must not silently corrupt entire statistical windows into NaNs.',
      commonMistakes: [
        'Calling `np.mean()` on uncleaned data and getting `nan` outputs downstream',
        'Filtering NaN with `x == np.nan` instead of `np.isnan(x)`'
      ]
    }
  },
  {
    id: 'pd-04',
    domain: 'Pandas',
    topic: 'Pandas',
    subtopic: 'Duplicate handling',
    difficulty: 'Beginner',
    format: 'mcq',
    prompt: 'You have a customer table with duplicate `email` entries and want to keep only the latest record for each customer. Which code snippet accomplishes this?',
    options: [
      { id: 'opt-a', label: 'A', text: "df.sort_values('signup_date').drop_duplicates(subset=['email'], keep='last')" },
      { id: 'opt-b', label: 'B', text: "df.drop_duplicates(subset=['email'], keep='none')" },
      { id: 'opt-c', label: 'C', text: "df.distinct(['email'])" },
      { id: 'opt-d', label: 'D', text: "df.filter(duplicates=False)" }
    ],
    correctAnswer: 'opt-a',
    hints: [
      'First sort by timestamp in ascending order.',
      'Then use `drop_duplicates` specifying `keep=\'last\'`.',
      'The argument is `subset=[\'email\']`.'
    ],
    feedback: {
      explanation: 'Sorting by `signup_date` puts the newest record at the end of each customer group. Then `drop_duplicates(subset=[\'email\'], keep=\'last\')` preserves the final (latest) entry while discarding older duplicates.',
      whatWentWellSummary: 'Chained temporal sorting with subset duplicate dropping correctly.',
      missingSummary: 'Selected non-existent methods (`distinct`) or dropped all records.',
      alternativeApproaches: 'In SQL: `ROW_NUMBER() OVER (PARTITION BY email ORDER BY signup_date DESC) = 1`.',
      realWorldApplication: 'Customer data deduplication before marketing campaigns to avoid duplicate charges or spamming.',
      commonMistakes: [
        'Dropping duplicates without first sorting by date, retaining random records',
        'Setting `keep=False`, which deletes all rows with any duplicate'
      ]
    }
  },
  {
    id: 'pd-05',
    domain: 'Pandas',
    topic: 'Pandas',
    subtopic: 'Pivot tables',
    difficulty: 'Intermediate',
    format: 'predict-output',
    prompt: 'What is the default aggregation function (`aggfunc`) in `pd.pivot_table()` if not explicitly specified?',
    correctAnswer: ['mean'],
    hints: [
      'Does it calculate sum, count, or average by default?',
      'In Pandas, the default is the arithmetic average.',
      'The string keyword is 4 letters.'
    ],
    feedback: {
      explanation: 'Unlike Microsoft Excel which defaults to `count` for text or `sum` for numbers, `pd.pivot_table()` in Pandas defaults to `aggfunc=\'mean\'`.',
      whatWentWellSummary: 'Recognized default mean aggregation in Pandas pivot tables.',
      missingSummary: 'Assumed default was sum or count.',
      alternativeApproaches: 'Explicitly setting `aggfunc=\'sum\'` or passing a dictionary of aggregations (`aggfunc={\'sales\': \'sum\', \'rating\': \'mean\'}`) prevents subtle statistical bugs.',
      realWorldApplication: 'Financial reports and cohort analytics where summary tables aggregate multi-dimensional transaction matrices.',
      commonMistakes: [
        'Assuming pivot_table calculates sums by default like Excel does',
        'Confusing `pivot()` (requires unique index/columns with no aggregation) with `pivot_table()`'
      ]
    }
  }
];
