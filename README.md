
# One More Run: Neon Edition

A professional-grade hyper-casual runner built with React and HTML5 Canvas.

## 🚀 How to Run Locally

Since this project uses modern ES Modules and Import Maps, it must be served via a web server (it cannot be run by double-clicking the `index.html` file due to CORS restrictions on modules).

1.  **Using VS Code:** Install the **Live Server** extension, right-click `index.html`, and select "Open with Live Server".
2.  **Using Terminal:**
    ```bash
    # If you have Node.js installed
    npx serve .
    
    # Or using Python
    python -m http.server 8000
    ```
3.  Navigate to `http://localhost:3000` (or the port provided).

## 🌍 How to Deploy

### GitHub Pages
1.  Push this entire project to a new GitHub repository.
2.  Go to **Settings > Pages**.
3.  Under **Build and deployment**, set Source to **Deploy from a branch**.
4.  Select the `main` branch and `/ (root)` folder.
5.  Click **Save**. Your game will be live in minutes!

### Netlify
1.  Drag and drop this project folder onto the **Netlify Drop** zone.
2.  *OR* Connect your GitHub repo.
3.  Set the **Base Directory** to `/` and leave the **Build Command** empty.
4.  Set the **Publish Directory** to `/`.

## 🎮 Features
- **Neon Horizon Parallax:** Multi-layer background system.
- **Perfect Jump System:** Skill-based scoring rewards.
- **Dynamic Difficulty:** Speed increases as you play.
- **Save System:** Persists high scores via LocalStorage.
