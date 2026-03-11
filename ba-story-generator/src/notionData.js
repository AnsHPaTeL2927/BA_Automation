export const NOTION_PAGES = [
  { id: "320287ee-7eca-81ab-be73-c3b1788d95c4", title: "Mobile App Login Flow",          tag: "Mobile",     date: "2026-03-10" },
  { id: "320287ee-7eca-8188-a366-ef5483fdf27f", title: "E-Commerce Checkout Redesign",   tag: "E-Commerce", date: "2026-03-09" },
  { id: "320287ee-7eca-81aa-902f-ffc58cc3806d", title: "HR Leave Management System",     tag: "HR",         date: "2026-03-08" },
  { id: "320287ee-7eca-814f-ba6b-ec1c87087d9d", title: "Customer Support Ticket System", tag: "Support",    date: "2026-03-07" },
  { id: "320287ee-7eca-8102-b44b-e97ac344a4b8", title: "Inventory Management Dashboard", tag: "Operations", date: "2026-03-06" },
  { id: "320287ee-7eca-8017-9b9e-f849135fcc5f", title: "Customer Portal Redesign",       tag: "Portal",     date: "2026-03-11" },
];

export const PAGE_CONTENT = {
  "320287ee-7eca-81ab-be73-c3b1788d95c4": `Meeting: Mobile App Login Flow — March 10, 2026
Attendees: PM Riya, BA Arjun, Dev Lead Karan

- Users drop off at login — only email/password supported
- Add Google and Apple social login
- Smoother forgot password experience needed
- OTP via SMS as alternative to password
- Sessions active 30 days unless manually logged out
- Remember Me checkbox on login screen
- Biometric login (fingerprint/face ID) for returning mobile users
- Lock account after 5 failed attempts, send unlock email

Priority: High — blocking Q2 launch`,

  "320287ee-7eca-8188-a366-ef5483fdf27f": `Meeting: Checkout Flow Redesign — March 9, 2026
Attendees: Product Owner Sneha, BA Team, UX Designer Priya

- 68% cart abandonment at payment step
- Too many steps confuse users
- No guest checkout — forced account creation is frustrating
- Coupon code field hard to find
- No order summary visible during payment
- Delivery date estimate missing
- Users want to save multiple delivery addresses
- PayPal and UPI payment options needed
- Mobile checkout broken on Android

Goal: Reduce cart abandonment by 30% in Q2`,

  "320287ee-7eca-81aa-902f-ffc58cc3806d": `Meeting: HR Leave Management Portal — March 8, 2026
Attendees: HR Head Meena, IT Manager Suresh, BA Komal

- Employees apply for leave from web and mobile
- Manager notified instantly when team member applies
- Leave balance visible on dashboard (earned, sick, casual)
- Multi-level approval: manager first, then HR
- HR configures leave types and entitlements per role
- Auto-reject if employee applies during blackout period
- Calendar view showing all team leaves for managers
- Payroll integration to auto-deduct LOP
- Cancel approved leave up to 24 hours before
- Monthly leave reports exportable to Excel`,

  "320287ee-7eca-814f-ba6b-ec1c87087d9d": `Meeting: Support Ticket System Revamp — March 7, 2026
Attendees: Support Head Vikram, BA Team, CTO Rahul

Problems:
- Tickets getting lost, no assignment workflow
- Customers have no ticket status visibility
- Agents cannot see customer purchase history
- No SLA tracking — deadlines breached unnoticed
- No escalation rules for critical issues

Features wanted:
- Customer portal to raise and track tickets
- Auto-assign tickets by category and agent workload
- SLA timer with color-coded urgency on every ticket
- Email/SMS updates on status change
- Agent view: full customer history — orders, past tickets
- Auto-escalate if unresolved after 24hrs
- CSAT survey after ticket closure
- Manager dashboard: open/closed/SLA breach metrics`,

  "320287ee-7eca-8102-b44b-e97ac344a4b8": `Meeting: Warehouse Inventory Dashboard — March 6, 2026
Attendees: Operations Manager Deepak, BA Priyanka, Dev Team

Problems:
- Stock tracked in Excel — error prone
- No real-time visibility on low stock
- Purchase orders raised manually via email
- No barcode scanning
- Paper-based picking lists

Requirements:
- Real-time stock dashboard per warehouse
- Auto-alert when stock falls below reorder threshold
- Raise and approve purchase orders in system
- Barcode/QR scan for stock-in and stock-out
- Batch and expiry tracking for perishables
- Stock transfer between warehouses with approval
- Reports: stock aging, turnover rate, shrinkage
- Role-based access: staff vs managers vs finance`,

  "320287ee-7eca-8017-9b9e-f849135fcc5f": `Meeting: Customer Portal Redesign — March 11, 2026
Attendees: PM Sarah, Dev Lead Mike, BA Team

- Login with email and social accounts (Google, Microsoft)
- Dashboard showing recent orders, invoices, support tickets
- Filter and search order history
- Reorder button on past orders — high priority
- Mobile experience broken, needs responsive design
- Finance team: export invoice data to CSV/Excel
- Support: customers can attach files when raising tickets`,
};

