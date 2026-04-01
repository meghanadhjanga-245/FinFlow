# FinFlow - Luxury Finance Dashboard

FinFlow is a high-end, production-grade Finance Dashboard built to evaluate understanding of frontend development, UI/UX design, and complex state management.

## 💎 Features

- **Luxury Aesthetic**: Designed with a "Bloomberg meets Apple" dark-mode theme using customized glassmorphism effects, inner glows, and a dot-grid texture.
- **Dynamic Dashboard**: 
  - Summary cards for Total Balance, Income, Expenses, and Savings Rate.
  - Animated count-up numbers on load.
  - Interactive 6-month balance trend chart (AreaChart).
  - Categorical spending breakdown (PieChart).
  - Preview of the 5 most recent activities.
- **Advanced Transactions Management**:
  - Full search capability across descriptions.
  - Filters for Categories, Types, and Timeframe (months).
  - Sortable columns (Date, Amount).
  - **CSV Export**: Dedicated export functionality accessible to all roles.
  - **Admin Mode**: Full CRUD (Create, Read, Update, Delete) capabilities.
  - **Viewer Mode**: Safe, read-only interface for data consumption.
- **Intelligent Insights**:
  - Top spending category detection.
  - Income vs Expense ratio tracking.
  - Month-over-month bar chart comparison.
  - Contextual financial tips based on transactional data.
- **Robust Infrastructure**:
  - **State Management**: Handled via `useReducer` for predictable state transitions.
  - **Persistence**: Transactions and user roles are persisted to `localStorage`.
  - **Responsive Layout**: Collapsible sidebar on desktop, bottom navigation on mobile, and adaptive layouts for all screen sizes.
  - **Performance**: Skeleton loaders and smooth transitions for a premium feel.

## 🛠️ Tech Stack

- **Framework**: React 19 (Vite)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Fonts**: DM Sans (Custom Injected)

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open `http://localhost:5173` in your browser.

## 🏗️ Technical Approach

- **Self-Contained Logic**: To meet the specific requirement of a "single self-contained React file", the core logic, components, and mock data generation are centralized in `App.jsx`.
- **Role-Based UI**: The interface dynamically hides/shows administrative controls based on the `state.role` toggle.
- **Glassmorphism**: Achieved using backdrop-blur and semi-transparent borders to maintain the "frosted glass" premium aesthetic.
- **Mock Data**: A utility function generates 30+ transactions across the last 6 months to ensure a populate and realistic environment.

---
Created with ❤️ by Antigravity
