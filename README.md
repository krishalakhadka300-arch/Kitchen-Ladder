# Culinary Journey

Build a simple, modern full-stack web app for learning cooking through 3 skill levels:

Beginner → Expert → Pro

Main Idea

Users start at Beginner and unlock the next level only after completing 100% of the recipes in their current level.

Tech

React frontend

Node.js + Express backend

Simple database such as PostgreSQL or SQLite

JWT authentication

REST API

Authentication

Create:

Register

Login

Logout

Each user should have their own progress saved in the database.

Levels

Beginner: unlocked by default

Expert: locked until all Beginner recipes are completed

Pro: locked until all Expert recipes are completed

The level restriction should work on both the frontend and backend.

Dashboard

Show:

Current level

Progress percentage

Completed recipes

Total recipes

Progress bar

Next locked/unlocked level

Example:

Beginner — 7/10 completed — 70%

Recipes

Create recipe cards with:

Image

Name

Difficulty

Cooking time

Tags

Users can search recipes by:

Name

Ingredients

Tags

Recipe Details

Each recipe should have:

Ingredients with checkboxes

Step-by-step cooking instructions

Cooking time

Difficulty

Mark as Completed button

When a recipe is completed, save it to the user's progress and automatically check if the next level should unlock.

Custom Recipes

Logged-in users can create their own recipes.

They can:

Create

View

Edit

Delete

Only the owner can edit or delete their custom recipes.

API

Create simple REST endpoints:

POST /api/auth/register
POST /api/auth/login

GET /api/recipes
GET /api/recipes/:id
POST /api/recipes
PUT /api/recipes/:id
DELETE /api/recipes/:id

GET /api/progress
POST /api/progress/complete


Support recipe search and level filtering:

GET /api/recipes?level=beginner&search=chicken


Design

Make the UI:

Clean

Modern

Simple

Responsive

Food-focused

Use warm, natural colors, clean cards, good typography, and subtle animations.

Main pages:

Home

Login

Register

Dashboard

Recipes

Recipe Details

My Recipes

Create/Edit Recipe

Important

Keep the project simple and lightweight. Do not add unnecessary features or complicated architecture.

The final app should be fully functional:

Register → Login → Learn Beginner Recipes → Complete Recipes → Unlock Expert → Unlock Pro → Create Your Own Recipes.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
