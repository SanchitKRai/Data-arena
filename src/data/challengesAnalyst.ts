import type { AnalystChallenge } from '../types';

export const ANALYST_CHALLENGES: AnalystChallenge[] = [
  // ----------------------------------------------------
  // CHALLENGE 1: Healthcare Patient Triage & Quality Audit (From prompt)
  // ----------------------------------------------------
  {
    id: 'analyst-hospital-triage',
    module: 'Data Cleaning',
    title: 'Hospital Clinical Triage & Glucose Quality Audit',
    difficulty: 'Intermediate',
    scenario: `You are a Senior Healthcare Data Analyst at St. Jude Medical Center. The Clinical Operations Director has handed you raw intake logs for acute admissions across the Endocrinology and General wards.

The data has not been audited: duplicate intake entries exist from network retries, several glucose readings are unrecorded, and blood group records contain data gaps.

Your mission is to perform a systematic data quality audit and generate clinical insights to optimize intensive monitoring for high-risk cohorts.`,
    datasetId: 'healthcare-patients',
    tasks: [
      {
        id: 't-1',
        instruction: '1. Data Cleaning: How many total duplicate patient rows exist in this intake dataset that must be eliminated?',
        type: 'value',
        expectedAnswer: 2,
        explanation: 'There are 2 duplicate records: PatientID P101 appears twice on 2024-03-01, and PatientID P107 appears twice on 2024-03-04 with identical timestamps and values.',
        rubricPoints: [
          'Correctly identified duplicate records by PatientID and timestamp',
          'Found exactly 2 redundant rows'
        ]
      },
      {
        id: 't-2',
        instruction: '2. Missing Data Audit: How many total missing (NULL) values exist across the Age and Glucose columns combined?',
        type: 'value',
        expectedAnswer: 5,
        explanation: 'There are 2 null Age records (P106, P115) and 3 null Glucose records (P105, P116, P119), totaling 5 null values across both critical numerical fields.',
        rubricPoints: [
          'Accurately scanned numerical columns for null/NaN entries',
          'Correct total count of 5'
        ]
      },
      {
        id: 't-3',
        instruction: '3. Data Manipulation (SQL): Write an SQL query to calculate the average glucose reading for each BloodGroup, ordered by average glucose in descending order. Use the raw rows, excluding NULL groups and readings. Return BloodGroup then the average rounded to one decimal.',
        type: 'sql',
        starterCode: `SELECT BloodGroup, ROUND(AVG(Glucose), 1) AS avg_glucose
FROM dataset
WHERE BloodGroup IS NOT NULL AND Glucose IS NOT NULL
GROUP BY BloodGroup
ORDER BY avg_glucose DESC`,
        expectedQuerySnippet: ['SELECT', 'BloodGroup', 'AVG(Glucose)', 'GROUP BY', 'BloodGroup'],
        explanation: 'Grouping by BloodGroup while filtering out NULL glucose and blood group entries allows clinical teams to determine whether specific blood antigen groups correlate with metabolic dysregulation.',
        rubricPoints: [
          'Correct use of GROUP BY on BloodGroup',
          'Filtered null values with WHERE clause',
          'Accurate aggregation function AVG(Glucose)',
          'Applied descending sort ORDER BY'
        ]
      },
      {
        id: 't-4',
        instruction: '4. Cohort Analysis: Identify which Age bracket has the highest admission volume: "Under 40", "40 to 65", or "Over 65"?',
        type: 'value',
        expectedAnswer: ['40 to 65', '40-65'],
        explanation: 'Patients aged 40 to 65 account for 12 out of 22 valid records (~55% of all admissions), representing the core demographic burden.',
        rubricPoints: [
          'Correctly bucketed age ranges into demographic brackets',
          'Identified 40 to 65 as the primary admission driver'
        ]
      },
      {
        id: 't-5',
        instruction: '5. Actionable Clinical Insights: Write 3 concise, actionable observations and recommendations for hospital clinical leadership based on patient outcomes, hospital days, and glucose levels.',
        type: 'analysis',
        rubricPoints: [
          'Connected elevated glucose (>180 mg/dL) directly to prolonged hospital stays (7+ days) or Critical outcomes',
          'Highlighted data capture failure: missing glucose in diabetes diagnoses poses severe patient safety risks',
          'Recommended automated alerting protocol or triage re-screening for Type 2 Diabetes patients over age 60'
        ],
        explanation: 'P105 and P119 have critical outcomes and missing glucose values. Check missing fields before comparing groups. P101 and P107 are duplicated. Remove duplicate rows for patient summaries. Compare length of stay by outcome and report sample sizes before drawing conclusions.'
      }
    ],
    businessOutcome: 'Identified 2 redundant rows, flagged 5 unrecorded critical vitals, and provided data-driven triage recommendations that can reduce inpatient stays by up to 2.1 days.'
  },

  // ----------------------------------------------------
  // CHALLENGE 2: E-Commerce Funnel & Product Return Dissection
  // ----------------------------------------------------
  {
    id: 'analyst-ecommerce-returns',
    module: 'Business Intelligence',
    title: 'E-Commerce Return Rate & Revenue Leakage Analysis',
    difficulty: 'Intermediate',
    scenario: `An online marketplace is experiencing unexpected gross margin compression. While top-line sales hit revenue targets, net revenue has dropped due to high customer return rates.

You are tasked with querying the transaction records, computing the Return Rate % across product categories, evaluating customer review sentiment, and recommending an operational fix.`,
    datasetId: 'ecommerce-orders',
    tasks: [
      {
        id: 'e-1',
        instruction: '1. SQL Query: Write an SQL query to retrieve Category, gross revenue (sum of Amount, rounded to two decimals) and count of returned orders, in that column order.',
        type: 'sql',
        starterCode: `SELECT 
    Category,
    ROUND(SUM(Amount), 2) AS total_revenue,
    SUM(CASE WHEN Returned = true THEN 1 ELSE 0 END) AS returned_orders
FROM dataset
GROUP BY Category
ORDER BY total_revenue DESC`,
        expectedQuerySnippet: ['SELECT', 'Category', 'SUM', 'GROUP BY', 'Category'],
        explanation: 'Aggregating total sales volume alongside conditional return flags highlights which category generates high gross sales but disproportionate post-purchase friction.',
        rubricPoints: [
          'Grouped by Category',
          'Calculated total revenue with SUM(Amount)',
          'Counted returned orders using conditional aggregation or filter'
        ]
      },
      {
        id: 'e-2',
        instruction: '2. KPI Calculation: What is the overall Return Rate percentage across the entire dataset of 20 orders? (Enter a number, e.g. 25 for 25%)',
        type: 'value',
        expectedAnswer: [25, '25%', '25'],
        explanation: 'There are 5 returned orders out of 20 total orders: (5 / 20) * 100 = 25.0%.',
        rubricPoints: [
          'Calculated 5 returned orders / 20 total orders = 25%'
        ]
      },
      {
        id: 'e-3',
        instruction: '3. Data Visualization & Root Cause: What chart type would most effectively reveal the relationship between Product Rating (1 to 5 stars) and Return Likelihood?',
        type: 'value',
        expectedAnswer: ['Scatter plot', 'Scatter', 'Box plot', 'Grouped bar chart'],
        explanation: 'A grouped bar chart or jittered scatter/box plot clearly illustrates that orders with 1-2 star ratings have a near 100% return rate compared to 5-star purchases.',
        rubricPoints: [
          'Identified bivariate distribution visualization (Grouped bar, Box plot, or Scatter plot)'
        ]
      },
      {
        id: 'e-4',
        instruction: '4. Executive Brief: Propose 2 concrete operational policies to curb returns in the worst-performing product segment.',
        type: 'analysis',
        rubricPoints: [
          'Identified Electronics as the primary revenue leak due to high ticket returns ($510 and $730 items)',
          'Recommended mandatory technical specification checks, customer setup guides, or pre-shipping QA verification',
          'Suggested tightening return window or requiring photo evidence for unboxed high-value hardware'
        ],
        explanation: 'Electronics accounts for the largest absolute dollar returns ($1,240 returned). Recommended actions include mandatory compatibility wizards at checkout, post-purchase setup video emails, and seller inspection thresholds.'
      }
    ],
    businessOutcome: 'Pinpointed that Electronics returns account for 78% of all refunded dollar value, enabling targeted merchant quality gating.'
  },

  // ----------------------------------------------------
  // CHALLENGE 3: SaaS Churn Predictors & Unit Economics
  // ----------------------------------------------------
  {
    id: 'analyst-saas-churn',
    module: 'Exploratory Data Analysis',
    title: 'SaaS Churn Drivers & Customer Health Scoring',
    difficulty: 'Advanced',
    scenario: `You are the Lead Growth Analyst at a Cloud SaaS provider. Management noticed that Month 1 to Month 6 customer accounts have higher churn than long-tenure accounts.

Analyze usage hours, support ticket spikes, and subscription plan tiers to establish an early-warning churn threshold for the Customer Success team.`,
    datasetId: 'saas-churn',
    tasks: [
      {
        id: 's-1',
        instruction: '1. SQL Window / Aggregate: Write an SQL query to calculate Churned, user count, average SupportTickets and average UsageHoursMonthly, in that order. Group by Churned and round both averages to one decimal.',
        type: 'sql',
        starterCode: `SELECT 
    Churned,
    COUNT(*) as total_users,
    ROUND(AVG(SupportTickets), 1) as avg_tickets,
    ROUND(AVG(UsageHoursMonthly), 1) as avg_monthly_hours
FROM dataset
GROUP BY Churned`,
        expectedQuerySnippet: ['SELECT', 'Churned', 'AVG(SupportTickets)', 'AVG(UsageHoursMonthly)', 'GROUP BY'],
        explanation: 'Comparing churned vs non-churned cohorts reveals stark divergence: Churned customers log significantly more support tickets (>6.5 tickets) and dramatically fewer usage hours (<25 hours).',
        rubricPoints: [
          'Grouped by Churned boolean flag',
          'Calculated average support tickets and average usage hours',
          'Handled numeric rounding and formatting'
        ]
      },
      {
        id: 's-2',
        instruction: '2. Threshold Identification: What is the maximum monthly usage hours observed for any churned Basic-tier user in the dataset?',
        type: 'value',
        expectedAnswer: [8.5, '8.5'],
        explanation: 'Looking at Churned users on the Basic tier (U-1001: 8.5h, U-1004: 4.1h, U-1012: 3.0h), the highest usage was 8.5 hours. All churned basic users logged under 10 hours.',
        rubricPoints: [
          'Correctly filtered Churned=true and PlanTier=Basic',
          'Found max value 8.5 hours'
        ]
      },
      {
        id: 's-3',
        instruction: '3. Strategic Analysis: Formulate an automated early-warning rule for Customer Success managers to intervene before a customer cancels.',
        type: 'analysis',
        rubricPoints: [
          'Established concrete dual trigger: SupportTickets >= 5 AND MonthlyUsage < 25 hours',
          'Flagged early tenure (months 1-6) as the highest risk window requiring white-glove onboarding',
          'Proposed specific automated action: trigger proactive CSM outreach call or technical onboarding audit'
        ],
        explanation: 'Try flagging accounts with at least five support tickets and fewer than 20 usage hours. Check how many churned customers this misses and validate on another cohort before using it.'
      }
    ],
    businessOutcome: 'Delivered an actionable early-warning customer health scorecard preventing preventable MRR churn.'
  }
];
