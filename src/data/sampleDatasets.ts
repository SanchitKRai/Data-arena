import type { Dataset } from '../types';

export const HEALTHCARE_DATASET: Dataset = {
  id: 'healthcare-patients',
  name: 'Hospital Patient Triage & Glucose Records',
  description: 'Realistic hospital admission records with age, blood group, glucose levels, diagnosis, and patient outcomes. Contains duplicate and null records for cleaning exercises.',
  recordCount: 24,
  category: 'Healthcare',
  columns: [
    { name: 'PatientID', type: 'string', nullCount: 0, sampleValues: ['P101', 'P102', 'P103'] },
    { name: 'Age', type: 'number', nullCount: 2, sampleValues: [54, 42, 68] },
    { name: 'BloodGroup', type: 'string', nullCount: 1, sampleValues: ['O+', 'A+', 'B+'] },
    { name: 'Glucose', type: 'number', nullCount: 3, sampleValues: [142, 98, 210] },
    { name: 'Diagnosis', type: 'string', nullCount: 0, sampleValues: ['Type 2 Diabetes', 'Hypertension', 'Normal'] },
    { name: 'AdmissionDate', type: 'string', nullCount: 0, sampleValues: ['2024-03-01', '2024-03-02'] },
    { name: 'HospitalDays', type: 'number', nullCount: 0, sampleValues: [4, 2, 7] },
    { name: 'Outcome', type: 'string', nullCount: 0, sampleValues: ['Discharged', 'Transferred', 'Critical'] }
  ],
  data: [
    { PatientID: 'P101', Age: 54, BloodGroup: 'O+', Glucose: 142, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-01', HospitalDays: 4, Outcome: 'Discharged' },
    { PatientID: 'P102', Age: 42, BloodGroup: 'A+', Glucose: 98, Diagnosis: 'Normal', AdmissionDate: '2024-03-01', HospitalDays: 2, Outcome: 'Discharged' },
    { PatientID: 'P103', Age: 68, BloodGroup: 'B+', Glucose: 215, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-02', HospitalDays: 7, Outcome: 'Transferred' },
    { PatientID: 'P104', Age: 31, BloodGroup: 'O-', Glucose: 105, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-02', HospitalDays: 3, Outcome: 'Discharged' },
    { PatientID: 'P105', Age: 72, BloodGroup: 'AB+', Glucose: null, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-03', HospitalDays: 9, Outcome: 'Critical' },
    { PatientID: 'P106', Age: null, BloodGroup: 'A-', Glucose: 110, Diagnosis: 'Normal', AdmissionDate: '2024-03-03', HospitalDays: 1, Outcome: 'Discharged' },
    { PatientID: 'P107', Age: 49, BloodGroup: 'B+', Glucose: 180, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-04', HospitalDays: 5, Outcome: 'Discharged' },
    { PatientID: 'P108', Age: 61, BloodGroup: 'O+', Glucose: 165, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-04', HospitalDays: 6, Outcome: 'Transferred' },
    // Duplicate row for data cleaning challenge:
    { PatientID: 'P101', Age: 54, BloodGroup: 'O+', Glucose: 142, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-01', HospitalDays: 4, Outcome: 'Discharged' },
    { PatientID: 'P109', Age: 58, BloodGroup: 'A+', Glucose: 130, Diagnosis: 'Normal', AdmissionDate: '2024-03-05', HospitalDays: 3, Outcome: 'Discharged' },
    { PatientID: 'P110', Age: 77, BloodGroup: 'O+', Glucose: 240, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-05', HospitalDays: 11, Outcome: 'Critical' },
    { PatientID: 'P111', Age: 39, BloodGroup: 'B-', Glucose: 92, Diagnosis: 'Normal', AdmissionDate: '2024-03-06', HospitalDays: 2, Outcome: 'Discharged' },
    { PatientID: 'P112', Age: 64, BloodGroup: null, Glucose: 155, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-06', HospitalDays: 5, Outcome: 'Discharged' },
    { PatientID: 'P113', Age: 81, BloodGroup: 'AB+', Glucose: 195, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-07', HospitalDays: 8, Outcome: 'Transferred' },
    { PatientID: 'P114', Age: 45, BloodGroup: 'O+', Glucose: 125, Diagnosis: 'Normal', AdmissionDate: '2024-03-07', HospitalDays: 2, Outcome: 'Discharged' },
    { PatientID: 'P115', Age: null, BloodGroup: 'B+', Glucose: 172, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-08', HospitalDays: 4, Outcome: 'Discharged' },
    { PatientID: 'P116', Age: 52, BloodGroup: 'A+', Glucose: null, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-08', HospitalDays: 6, Outcome: 'Discharged' },
    // Duplicate row:
    { PatientID: 'P107', Age: 49, BloodGroup: 'B+', Glucose: 180, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-04', HospitalDays: 5, Outcome: 'Discharged' },
    { PatientID: 'P117', Age: 67, BloodGroup: 'O+', Glucose: 202, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-09', HospitalDays: 7, Outcome: 'Transferred' },
    { PatientID: 'P118', Age: 34, BloodGroup: 'A-', Glucose: 88, Diagnosis: 'Normal', AdmissionDate: '2024-03-09', HospitalDays: 1, Outcome: 'Discharged' },
    { PatientID: 'P119', Age: 71, BloodGroup: 'B+', Glucose: null, Diagnosis: 'Type 2 Diabetes', AdmissionDate: '2024-03-10', HospitalDays: 10, Outcome: 'Critical' },
    { PatientID: 'P120', Age: 59, BloodGroup: 'O+', Glucose: 148, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-10', HospitalDays: 4, Outcome: 'Discharged' },
    { PatientID: 'P121', Age: 43, BloodGroup: 'A+', Glucose: 115, Diagnosis: 'Normal', AdmissionDate: '2024-03-11', HospitalDays: 3, Outcome: 'Discharged' },
    { PatientID: 'P122', Age: 66, BloodGroup: 'O-', Glucose: 168, Diagnosis: 'Hypertension', AdmissionDate: '2024-03-11', HospitalDays: 5, Outcome: 'Discharged' }
  ]
};

export const ECOMMERCE_DATASET: Dataset = {
  id: 'ecommerce-orders',
  name: 'E-Commerce Transactions & Customer Returns',
  description: 'Retail transactions across categories including discounts, customer ratings, payment channels, and returns.',
  recordCount: 20,
  category: 'E-Commerce',
  columns: [
    { name: 'OrderID', type: 'string', nullCount: 0, sampleValues: ['ORD-701', 'ORD-702'] },
    { name: 'CustomerID', type: 'string', nullCount: 0, sampleValues: ['CUST-21', 'CUST-35'] },
    { name: 'Category', type: 'string', nullCount: 0, sampleValues: ['Electronics', 'Apparel', 'Home'] },
    { name: 'Amount', type: 'number', nullCount: 0, sampleValues: [149.99, 45.0, 320.0] },
    { name: 'DiscountPct', type: 'number', nullCount: 0, sampleValues: [10, 0, 25] },
    { name: 'PaymentMethod', type: 'string', nullCount: 0, sampleValues: ['Credit Card', 'UPI', 'PayPal'] },
    { name: 'Rating', type: 'number', nullCount: 2, sampleValues: [5, 4, 3] },
    { name: 'Returned', type: 'boolean', nullCount: 0, sampleValues: [false, true] }
  ],
  data: [
    { OrderID: 'ORD-701', CustomerID: 'CUST-21', Category: 'Electronics', Amount: 399.00, DiscountPct: 10, PaymentMethod: 'Credit Card', Rating: 5, Returned: false },
    { OrderID: 'ORD-702', CustomerID: 'CUST-88', Category: 'Apparel', Amount: 65.50, DiscountPct: 15, PaymentMethod: 'UPI', Rating: 4, Returned: false },
    { OrderID: 'ORD-703', CustomerID: 'CUST-35', Category: 'Home', Amount: 180.00, DiscountPct: 0, PaymentMethod: 'Credit Card', Rating: 2, Returned: true },
    { OrderID: 'ORD-704', CustomerID: 'CUST-42', Category: 'Electronics', Amount: 850.00, DiscountPct: 5, PaymentMethod: 'PayPal', Rating: 5, Returned: false },
    { OrderID: 'ORD-705', CustomerID: 'CUST-99', Category: 'Books', Amount: 32.00, DiscountPct: 20, PaymentMethod: 'UPI', Rating: 5, Returned: false },
    { OrderID: 'ORD-706', CustomerID: 'CUST-14', Category: 'Apparel', Amount: 120.00, DiscountPct: 10, PaymentMethod: 'Credit Card', Rating: 3, Returned: true },
    { OrderID: 'ORD-707', CustomerID: 'CUST-73', Category: 'Electronics', Amount: 240.00, DiscountPct: 0, PaymentMethod: 'Debit Card', Rating: null, Returned: false },
    { OrderID: 'ORD-708', CustomerID: 'CUST-55', Category: 'Home', Amount: 95.00, DiscountPct: 15, PaymentMethod: 'UPI', Rating: 4, Returned: false },
    { OrderID: 'ORD-709', CustomerID: 'CUST-61', Category: 'Electronics', Amount: 510.00, DiscountPct: 10, PaymentMethod: 'Credit Card', Rating: 1, Returned: true },
    { OrderID: 'ORD-710', CustomerID: 'CUST-22', Category: 'Books', Amount: 48.00, DiscountPct: 0, PaymentMethod: 'UPI', Rating: 4, Returned: false },
    { OrderID: 'ORD-711', CustomerID: 'CUST-83', Category: 'Apparel', Amount: 150.00, DiscountPct: 25, PaymentMethod: 'PayPal', Rating: 4, Returned: false },
    { OrderID: 'ORD-712', CustomerID: 'CUST-19', Category: 'Home', Amount: 310.00, DiscountPct: 5, PaymentMethod: 'Credit Card', Rating: null, Returned: false },
    { OrderID: 'ORD-713', CustomerID: 'CUST-38', Category: 'Electronics', Amount: 1200.00, DiscountPct: 12, PaymentMethod: 'Credit Card', Rating: 5, Returned: false },
    { OrderID: 'ORD-714', CustomerID: 'CUST-45', Category: 'Apparel', Amount: 45.00, DiscountPct: 0, PaymentMethod: 'UPI', Rating: 2, Returned: true },
    { OrderID: 'ORD-715', CustomerID: 'CUST-91', Category: 'Books', Amount: 28.00, DiscountPct: 10, PaymentMethod: 'Debit Card', Rating: 5, Returned: false },
    { OrderID: 'ORD-716', CustomerID: 'CUST-27', Category: 'Home', Amount: 220.00, DiscountPct: 20, PaymentMethod: 'Credit Card', Rating: 3, Returned: false },
    { OrderID: 'ORD-717', CustomerID: 'CUST-51', Category: 'Electronics', Amount: 410.00, DiscountPct: 8, PaymentMethod: 'PayPal', Rating: 4, Returned: false },
    { OrderID: 'ORD-718', CustomerID: 'CUST-66', Category: 'Apparel', Amount: 85.00, DiscountPct: 5, PaymentMethod: 'UPI', Rating: 4, Returned: false },
    { OrderID: 'ORD-719', CustomerID: 'CUST-78', Category: 'Books', Amount: 62.00, DiscountPct: 15, PaymentMethod: 'Credit Card', Rating: 5, Returned: false },
    { OrderID: 'ORD-720', CustomerID: 'CUST-12', Category: 'Electronics', Amount: 730.00, DiscountPct: 0, PaymentMethod: 'Credit Card', Rating: 2, Returned: true }
  ]
};

export const SAAS_CHURN_DATASET: Dataset = {
  id: 'saas-churn',
  name: 'B2B SaaS Subscription & Churn Metrics',
  description: 'Monthly recurring revenue, plan tier, support ticket counts, usage hours, and churn status for customer retention modeling.',
  recordCount: 16,
  category: 'SaaS',
  columns: [
    { name: 'UserID', type: 'string', nullCount: 0, sampleValues: ['U-1001', 'U-1002'] },
    { name: 'PlanTier', type: 'string', nullCount: 0, sampleValues: ['Basic', 'Pro', 'Enterprise'] },
    { name: 'MonthlyFee', type: 'number', nullCount: 0, sampleValues: [49, 149, 499] },
    { name: 'TenureMonths', type: 'number', nullCount: 0, sampleValues: [3, 14, 28] },
    { name: 'SupportTickets', type: 'number', nullCount: 0, sampleValues: [0, 5, 12] },
    { name: 'UsageHoursMonthly', type: 'number', nullCount: 0, sampleValues: [12.5, 84.0, 190.2] },
    { name: 'Churned', type: 'boolean', nullCount: 0, sampleValues: [true, false] }
  ],
  data: [
    { UserID: 'U-1001', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 4, SupportTickets: 6, UsageHoursMonthly: 8.5, Churned: true },
    { UserID: 'U-1002', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 18, SupportTickets: 1, UsageHoursMonthly: 94.2, Churned: false },
    { UserID: 'U-1003', PlanTier: 'Enterprise', MonthlyFee: 499, TenureMonths: 24, SupportTickets: 2, UsageHoursMonthly: 210.0, Churned: false },
    { UserID: 'U-1004', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 2, SupportTickets: 8, UsageHoursMonthly: 4.1, Churned: true },
    { UserID: 'U-1005', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 9, SupportTickets: 7, UsageHoursMonthly: 31.0, Churned: true },
    { UserID: 'U-1006', PlanTier: 'Enterprise', MonthlyFee: 499, TenureMonths: 36, SupportTickets: 0, UsageHoursMonthly: 340.5, Churned: false },
    { UserID: 'U-1007', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 14, SupportTickets: 1, UsageHoursMonthly: 25.8, Churned: false },
    { UserID: 'U-1008', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 5, SupportTickets: 9, UsageHoursMonthly: 19.4, Churned: true },
    { UserID: 'U-1009', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 8, SupportTickets: 3, UsageHoursMonthly: 14.2, Churned: false },
    { UserID: 'U-1010', PlanTier: 'Enterprise', MonthlyFee: 499, TenureMonths: 12, SupportTickets: 4, UsageHoursMonthly: 175.0, Churned: false },
    { UserID: 'U-1011', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 22, SupportTickets: 1, UsageHoursMonthly: 112.0, Churned: false },
    { UserID: 'U-1012', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 1, SupportTickets: 11, UsageHoursMonthly: 3.0, Churned: true },
    { UserID: 'U-1013', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 15, SupportTickets: 2, UsageHoursMonthly: 88.5, Churned: false },
    { UserID: 'U-1014', PlanTier: 'Basic', MonthlyFee: 49, TenureMonths: 6, SupportTickets: 4, UsageHoursMonthly: 18.0, Churned: false },
    { UserID: 'U-1015', PlanTier: 'Enterprise', MonthlyFee: 499, TenureMonths: 7, SupportTickets: 10, UsageHoursMonthly: 62.0, Churned: true },
    { UserID: 'U-1016', PlanTier: 'Pro', MonthlyFee: 149, TenureMonths: 31, SupportTickets: 0, UsageHoursMonthly: 145.0, Churned: false }
  ]
};

export const BUILT_IN_DATASETS = [
  HEALTHCARE_DATASET,
  ECOMMERCE_DATASET,
  SAAS_CHURN_DATASET
];
