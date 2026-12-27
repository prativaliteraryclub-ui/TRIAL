import type { StarterTemplate, WorkbookCategory } from '../types/sheetcraft';

export const TEMPLATE_CATEGORIES: WorkbookCategory[] = [
  'Finance',
  'Business',
  'Education',
  'Human Resources',
  'Events',
  'Personal Productivity',
];

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'tpl-monthly-budget',
    title: 'Monthly Budget Planner',
    category: 'Finance',
    description: 'Track income, fixed expenses, savings targets, and automatic variance formulas across 3 linked sheets.',
    tags: ['Budget', 'Formulas', 'Personal'],
    workbook: {
      title: 'Monthly Budget 2026',
      filename: 'Monthly_Budget_2026.xlsx',
      category: 'Finance',
      summary: 'Comprehensive monthly cashflow tracker with budgeted vs actual variance formulas.',
      sheets: [
        {
          name: 'Summary',
          columns: [
            { key: 'category', header: 'Category', width: 22, format: 'text' },
            { key: 'budget', header: 'Budgeted', width: 16, format: 'currency' },
            { key: 'actual', header: 'Actual', width: 16, format: 'currency' },
            { key: 'variance', header: 'Variance', width: 16, format: 'currency' },
          ],
          rows: [
            ['Housing & Rent', '1800', '1800', '=B2-C2'],
            ['Groceries & Dining', '650', '590', '=B3-C3'],
            ['Utilities & Internet', '260', '242', '=B4-C4'],
            ['Transportation', '220', '198', '=B5-C5'],
            ['Software & Subscriptions', '120', '104', '=B6-C6'],
            ['Savings & Investments', '1100', '1250', '=B7-C7'],
            ['Total', '=SUM(B2:B7)', '=SUM(C2:C7)', '=B8-C8'],
          ],
        },
        {
          name: 'Transactions',
          columns: [
            { key: 'date', header: 'Date', width: 14, format: 'date' },
            { key: 'item', header: 'Description', width: 26, format: 'text' },
            { key: 'cat', header: 'Category', width: 18, format: 'text' },
            { key: 'amount', header: 'Amount', width: 14, format: 'currency' },
          ],
          rows: [
            ['2026-12-01', 'Apartment Lease', 'Housing', '1800'],
            ['2026-12-04', 'Fresh Market Run', 'Groceries', '165'],
            ['2026-12-07', 'Fiber Internet', 'Utilities', '72'],
            ['2026-12-10', 'Transit Pass', 'Transportation', '95'],
            ['2026-12-14', 'Index Fund Contribution', 'Savings', '1250'],
            ['Total', '', '', '=SUM(D2:D6)'],
          ],
        },
        {
          name: 'Variance',
          columns: [
            { key: 'metric', header: 'Metric', width: 24, format: 'text' },
            { key: 'value', header: 'Value', width: 18, format: 'currency' },
            { key: 'note', header: 'Status', width: 22, format: 'text' },
          ],
          rows: [
            ['Total Budgeted Outflow', '=Summary!B8', 'Planned monthly allocation'],
            ['Total Actual Outflow', '=Summary!C8', 'Tracked spend & savings'],
            ['Net Monthly Difference', '=Summary!D8', '=IF(B4>=0,"On Track","Over Budget")'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-saas-revenue',
    title: 'Quarterly Revenue Model',
    category: 'Business',
    description: 'Track monthly recurring revenue, expansion, churn, and net growth rate with executive totals.',
    tags: ['MRR', 'Forecast', 'Executive'],
    workbook: {
      title: 'Quarterly Revenue Model',
      filename: 'Quarterly_Revenue_Model.xlsx',
      category: 'Business',
      summary: 'Monthly recurring revenue breakdown with net new MRR and cumulative growth tracking.',
      sheets: [
        {
          name: 'Revenue',
          columns: [
            { key: 'month', header: 'Month', width: 16, format: 'text' },
            { key: 'new_mrr', header: 'New MRR', width: 16, format: 'currency' },
            { key: 'expansion', header: 'Expansion', width: 16, format: 'currency' },
            { key: 'churn', header: 'Churn', width: 14, format: 'currency' },
            { key: 'net', header: 'Net Total', width: 16, format: 'currency' },
          ],
          rows: [
            ['July', '3100', '820', '210', '=B2+C2-D2'],
            ['August', '3450', '940', '190', '=B3+C3-D3'],
            ['September', '3890', '1060', '250', '=B4+C4-D4'],
            ['October', '4120', '1180', '220', '=B5+C5-D5'],
            ['November', '4380', '1310', '240', '=B6+C6-D6'],
            ['December', '4740', '1490', '260', '=B7+C7-D7'],
            ['Total', '=SUM(B2:B7)', '=SUM(C2:C7)', '=SUM(D2:D7)', '=SUM(E2:E7)'],
          ],
        },
        {
          name: 'KPIs',
          columns: [
            { key: 'kpi', header: 'Indicator', width: 24, format: 'text' },
            { key: 'val', header: 'Value', width: 16, format: 'currency' },
          ],
          rows: [
            ['Avg Monthly Net Revenue', '=AVERAGE(Revenue!E2:E7)'],
            ['Peak Monthly Revenue', '=MAX(Revenue!E2:E7)'],
            ['Total Six-Month Churn', '=Revenue!D8'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-student-gradebook',
    title: 'Class Gradebook & GPA',
    category: 'Education',
    description: 'Weighted assignment scores, automated averages, and pass/honor status checks.',
    tags: ['Education', 'Grades', 'Weighted'],
    workbook: {
      title: 'Autumn Gradebook',
      filename: 'Autumn_Gradebook.xlsx',
      category: 'Education',
      summary: 'Weighted classroom roster computing average percentages and academic standing.',
      sheets: [
        {
          name: 'Grades',
          columns: [
            { key: 'student', header: 'Student Name', width: 22, format: 'text' },
            { key: 'midterm', header: 'Midterm', width: 14, format: 'number' },
            { key: 'project', header: 'Project', width: 14, format: 'number' },
            { key: 'final', header: 'Final Exam', width: 14, format: 'number' },
            { key: 'avg', header: 'Average', width: 14, format: 'number' },
            { key: 'status', header: 'Standing', width: 14, format: 'text' },
          ],
          rows: [
            ['Aarav Mehta', '88', '94', '91', '=AVERAGE(B2:D2)', '=IF(E2>=90,"Honors","Pass")'],
            ['Elena Novak', '79', '86', '83', '=AVERAGE(B3:D3)', '=IF(E3>=90,"Honors","Pass")'],
            ['Lucas Park', '92', '95', '96', '=AVERAGE(B4:D4)', '=IF(E4>=90,"Honors","Pass")'],
            ['Maya Patel', '85', '89', '92', '=AVERAGE(B5:D5)', '=IF(E5>=90,"Honors","Pass")'],
            ['Class Mean', '=AVERAGE(B2:B5)', '=AVERAGE(C2:C5)', '=AVERAGE(D2:D5)', '=AVERAGE(E2:E5)', ''],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-hiring-pipeline',
    title: 'Hiring Pipeline Tracker',
    category: 'Human Resources',
    description: 'Track open roles, candidate stages, interviewer assignments, and salary bands cleanly.',
    tags: ['Recruiting', 'HR', 'Pipeline'],
    workbook: {
      title: 'Hiring Pipeline Q1',
      filename: 'Hiring_Pipeline_Q1.xlsx',
      category: 'Human Resources',
      summary: 'Active recruiting funnel monitoring role budgets and stage counts.',
      sheets: [
        {
          name: 'Candidates',
          columns: [
            { key: 'role', header: 'Role', width: 24, format: 'text' },
            { key: 'candidate', header: 'Candidate', width: 20, format: 'text' },
            { key: 'stage', header: 'Stage', width: 16, format: 'text' },
            { key: 'comp', header: 'Offer Band', width: 16, format: 'currency' },
            { key: 'score', header: 'Score (1-5)', width: 14, format: 'number' },
          ],
          rows: [
            ['Frontend Engineer', 'Nisha Verma', 'Final Round', '128000', '4.8'],
            ['Product Designer', 'Samir Rao', 'Portfolio Review', '115000', '4.5'],
            ['Data Analyst', 'Clara Hayes', 'Offer Sent', '98000', '4.9'],
            ['Ops Coordinator', 'David Lin', 'Screening', '74000', '4.1'],
            ['Summary', '', '', '=AVERAGE(D2:D5)', '=AVERAGE(E2:E5)'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-event-budget',
    title: 'Conference Event Planner',
    category: 'Events',
    description: 'Vendor quotes, attendee headcounts, venue deposits, and real-time remaining budget.',
    tags: ['Events', 'Vendors', 'Checklist'],
    workbook: {
      title: 'Summit Event Budget',
      filename: 'Summit_Event_Budget.xlsx',
      category: 'Events',
      summary: 'Full event cost planner comparing vendor estimates against actual invoices.',
      sheets: [
        {
          name: 'Vendors',
          columns: [
            { key: 'item', header: 'Line Item', width: 24, format: 'text' },
            { key: 'estimate', header: 'Estimate', width: 15, format: 'currency' },
            { key: 'actual', header: 'Actual', width: 15, format: 'currency' },
            { key: 'diff', header: 'Remaining', width: 15, format: 'currency' },
          ],
          rows: [
            ['Venue Rental', '8500', '8200', '=B2-C2'],
            ['Catering & Coffee', '4200', '4450', '=B3-C3'],
            ['Audio & Lighting', '2100', '1950', '=B4-C4'],
            ['Printed Badges', '650', '580', '=B5-C5'],
            ['Total', '=SUM(B2:B5)', '=SUM(C2:C5)', '=B6-C6'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-weekly-habits',
    title: 'Habit & Focus Tracker',
    category: 'Personal Productivity',
    description: 'Weekly consistency matrix with completion percentages and deep-work hour totals.',
    tags: ['Habits', 'Focus', 'Weekly'],
    workbook: {
      title: 'Weekly Focus Log',
      filename: 'Weekly_Focus_Log.xlsx',
      category: 'Personal Productivity',
      summary: 'Daily focus hour tracker and weekly consistency percentage rollup.',
      sheets: [
        {
          name: 'Focus Log',
          columns: [
            { key: 'day', header: 'Day', width: 14, format: 'text' },
            { key: 'deep', header: 'Deep Work (hrs)', width: 18, format: 'number' },
            { key: 'target', header: 'Target (hrs)', width: 16, format: 'number' },
            { key: 'rate', header: 'Completion', width: 16, format: 'percent' },
          ],
          rows: [
            ['Monday', '4.5', '4', '=B2/C2'],
            ['Tuesday', '3.8', '4', '=B3/C3'],
            ['Wednesday', '5.0', '4', '=B4/C4'],
            ['Thursday', '4.2', '4', '=B5/C5'],
            ['Friday', '3.5', '4', '=B6/C6'],
            ['Total / Avg', '=SUM(B2:B6)', '=SUM(C2:C6)', '=AVERAGE(D2:D6)'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-invoice-ledger',
    title: 'Client Invoice Ledger',
    category: 'Business',
    description: 'Invoice numbers, issue dates, payment status, and automatic outstanding balance sums.',
    tags: ['Invoices', 'Billing', 'Cashflow'],
    workbook: {
      title: 'Client Invoice Ledger',
      filename: 'Client_Invoice_Ledger.xlsx',
      category: 'Business',
      summary: 'Track billed invoices, received payments, and net outstanding amounts.',
      sheets: [
        {
          name: 'Invoices',
          columns: [
            { key: 'inv', header: 'Invoice #', width: 14, format: 'text' },
            { key: 'client', header: 'Client', width: 22, format: 'text' },
            { key: 'billed', header: 'Billed', width: 15, format: 'currency' },
            { key: 'paid', header: 'Paid', width: 15, format: 'currency' },
            { key: 'balance', header: 'Balance', width: 15, format: 'currency' },
          ],
          rows: [
            ['INV-1041', 'Northstar Labs', '3200', '3200', '=C2-D2'],
            ['INV-1042', 'Meridian Studio', '4800', '2400', '=C3-D3'],
            ['INV-1043', 'Crestline Media', '1950', '0', '=C4-D4'],
            ['Total', '', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)'],
          ],
        },
      ],
    },
  },
  {
    id: 'tpl-expense-report',
    title: 'Team Expense Report',
    category: 'Finance',
    description: 'Categorized travel, software, and equipment reimbursements with instant category rollups.',
    tags: ['Expenses', 'Receipts', 'Finance'],
    workbook: {
      title: 'Team Expense Report',
      filename: 'Team_Expense_Report.xlsx',
      category: 'Finance',
      summary: 'Reimbursement tracker summing travel, lodging, and operational receipts.',
      sheets: [
        {
          name: 'Expenses',
          columns: [
            { key: 'date', header: 'Date', width: 14, format: 'date' },
            { key: 'vendor', header: 'Description', width: 24, format: 'text' },
            { key: 'category', header: 'Category', width: 16, format: 'text' },
            { key: 'amount', header: 'Amount', width: 15, format: 'currency' },
          ],
          rows: [
            ['2026-12-03', 'Regional Rail Ticket', 'Travel', '142'],
            ['2026-12-05', 'Conference Hotel (2 nights)', 'Lodging', '388'],
            ['2026-12-06', 'Client Lunch', 'Meals', '76'],
            ['2026-12-09', 'Monitor Stand', 'Equipment', '64'],
            ['Total', '', '', '=SUM(D2:D5)'],
          ],
        },
      ],
    },
  },
];
