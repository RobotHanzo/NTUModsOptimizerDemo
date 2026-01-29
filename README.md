# NTUMods Optimizer Demo

A React application to demonstrate the NTUMods Optimizer feature, allowing users to select courses, block time slots, and generate optimized schedules.

## Prerequisites

- [Node.js](https://nodejs.org/) (version 18 or higher recommended)
- [Yarn](https://yarnpkg.com/) (package manager)

## Getting Started

1.  **Install dependencies**

    Open your terminal in the project directory and run:

    ```bash
    yarn install
    ```

2.  **Start the development server**

    Run the following command to start the local development server:

    ```bash
    yarn dev
    ```

    The terminal will show the local URL (typically `http://localhost:5173`). Open this URL in your browser to view the app.

3.  **Build for production**

    To build the application for production deployment:

    ```bash
    yarn build
    ```

    The build artifacts will be stored in the `dist/` directory.

4.  **Preview production build**

    To locally preview the production build:

    ```bash
    yarn preview
    ```

## Features

- **Course Selection**: Search and add courses from the NTUMods API.
- **Time Blocking**: Interactive grid to block specific time slots (e.g., for lunch or personal activities).
- **Optimization**: Generate schedule combinations based on selected courses and blocked times.
- **Dark Mode**: Fully supported dark theme.
- **API Switcher**: Toggle between Localhost and Production backends.

## Tech Stack

- React
- TypeScript
- Tailwind CSS (via CDN for simplicity in this demo)
- Vite
