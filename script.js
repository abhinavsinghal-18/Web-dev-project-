// HTML Elements
const workoutForm = document.getElementById("workoutForm");
const exerciseInput = document.getElementById("exercise");
const muscleInput = document.getElementById("muscleGroup");
const setsInput = document.getElementById("sets");
const repsInput = document.getElementById("reps");
const weightInput = document.getElementById("weight");
const dateInput = document.getElementById("workoutDate");
const historyBox = document.getElementById("workoutHistory");
const searchInput = document.getElementById("searchWorkout");
const filterInput = document.getElementById("filterMuscle");
const formMessage = document.getElementById("formMessage");
const suggestionsBox = document.getElementById("exerciseSuggestions");

const STORAGE_KEY = "fittrack_workouts";
let workouts = [];
let exerciseList = [];

// Today's Date
const today = new Date();
const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = todayString;
dateInput.max = todayString;

document.getElementById("todayDate").textContent =
    today.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// Load Workouts
function loadWorkouts() {
    try {
        workouts = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        workouts = [];
    }
}

// Save Workouts
function saveWorkouts() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
}

// Calculate Volume
function calculateVolume(workout) {
    return workout.sets * workout.reps * workout.weight;
}

// Update Dashboard
function updateDashboard() {
    const totalSets = workouts.reduce((sum, w) => sum + w.sets, 0);
    const totalVolume = workouts.reduce((sum, w) => sum + calculateVolume(w), 0);

    document.getElementById("totalWorkouts").textContent = workouts.length;
    document.getElementById("totalSets").textContent = totalSets;
    document.getElementById("totalVolume").textContent =
        totalVolume.toLocaleString("en-IN");
}

// Show Message
function showMessage(message, type = "success") {
    formMessage.textContent = message;
    formMessage.style.color = type === "error" ? "#dc2626" : "#16a34a";
}

// Escape HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Add Workout
function logWorkout(event) {
    event.preventDefault();

    const exercise = exerciseInput.value.trim();
    const muscleGroup = muscleInput.value;
    const sets = Number(setsInput.value);
    const reps = Number(repsInput.value);
    const weight = Number(weightInput.value);
    const date = dateInput.value;

    if (!exercise || !muscleGroup || !date ||
        !Number.isInteger(sets) || sets < 1 ||
        !Number.isInteger(reps) || reps < 1 ||
        !Number.isFinite(weight) || weight < 0) {
        showMessage("Please enter valid workout details.", "error");
        return;
    }

    if (date > todayString) {
        showMessage("Future dates are not allowed.", "error");
        return;
    }

    const duplicate = workouts.some(w =>
        w.exercise.toLowerCase() === exercise.toLowerCase() &&
        w.date === date
    );

    if (duplicate) {
        showMessage("This exercise is already added for this date.", "error");
        return;
    }

    const workout = {
        id: Date.now().toString(),
        exercise,
        muscleGroup,
        sets,
        reps,
        weight,
        date
    };

    workouts.push(workout);
    saveWorkouts();

    renderWorkouts();
    updateDashboard();
    showMessage("Workout added successfully!");

    workoutForm.reset();
    setsInput.value = 3;
    repsInput.value = 12;
    weightInput.value = 20;
    dateInput.value = todayString;
    suggestionsBox.classList.remove("show");
}

workoutForm.addEventListener("submit", logWorkout);

// Display Workout History
function renderWorkouts() {
    historyBox.innerHTML = "";

    const search = searchInput.value.trim().toLowerCase();
    const muscle = filterInput.value;

    const filtered = workouts.filter(w =>
        w.exercise.toLowerCase().includes(search) &&
        (muscle === "All" || w.muscleGroup === muscle)
    );

    if (filtered.length === 0) {
        historyBox.innerHTML = `
            <div class="empty">
                <h3>No workouts found</h3>
                <p>Add a workout or change your search filters.</p>
            </div>`;
        return;
    }

    const grouped = {};

    filtered.forEach(w => {
        if (!grouped[w.date]) grouped[w.date] = [];
        grouped[w.date].push(w);
    });

    Object.keys(grouped).sort((a, b) => b.localeCompare(a)).forEach(date => {
        const dateGroup = document.createElement("div");
        dateGroup.className = "date-group";

        const heading = document.createElement("h3");
        heading.className = "date-title";
        heading.textContent = new Date(date + "T00:00:00")
            .toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        dateGroup.appendChild(heading);

        grouped[date].forEach(w => {
            const card = document.createElement("div");
            card.className = "workout-card";

            card.innerHTML = `
                <div class="workout-head">
                    <div>
                        <h3>${escapeHTML(w.exercise)}</h3>
                        <span class="muscle-tag">${escapeHTML(w.muscleGroup)}</span>
                    </div>
                    <div class="actions">
                        <button class="action-btn delete-btn"
                            data-action="delete" data-id="${escapeHTML(w.id)}">
                            Delete
                        </button>
                    </div>
                </div>

                <div class="details">
                    <div class="detail"><span>Sets</span><strong>${w.sets}</strong></div>
                    <div class="detail"><span>Reps</span><strong>${w.reps}</strong></div>
                    <div class="detail"><span>Weight</span><strong>${w.weight} KG</strong></div>
                    <div class="detail">
                        <span>Volume</span>
                        <strong>${calculateVolume(w).toLocaleString("en-IN")} KG</strong>
                    </div>
                </div>

                <div class="actions">
                    <button class="action-btn" data-action="addSet"
                        data-id="${escapeHTML(w.id)}">+ Set</button>
                    <button class="action-btn" data-action="addRep"
                        data-id="${escapeHTML(w.id)}">+ Rep</button>
                </div>`;

            dateGroup.appendChild(card);
        });

        historyBox.appendChild(dateGroup);
    });
}

// Update Sets and Reps
function updateWorkout(id, type) {
    const workout = workouts.find(w => w.id === id);
    if (!workout) return;

    if (type === "addSet") workout.sets++;
    if (type === "addRep") workout.reps++;

    saveWorkouts();
    renderWorkouts();
    updateDashboard();
}

// Delete Workout
function deleteWorkout(id) {
    if (!confirm("Are you sure you want to delete this workout?")) return;

    workouts = workouts.filter(w => w.id !== id);
    saveWorkouts();
    renderWorkouts();
    updateDashboard();
}

// Handle Workout Buttons
historyBox.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { id, action } = button.dataset;

    if (action === "delete") {
        deleteWorkout(id);
    } else {
        updateWorkout(id, action);
    }
});

// Search and Filter
searchInput.addEventListener("input", renderWorkouts);
filterInput.addEventListener("change", renderWorkouts);

// Clear All Workouts
document.getElementById("clearAll").addEventListener("click", () => {
    if (workouts.length === 0) {
        alert("No workouts to clear!");
        return;
    }

    if (confirm("Are you sure you want to delete all workouts?")) {
        workouts = [];
        saveWorkouts();
        renderWorkouts();
        updateDashboard();
    }
});

// Default Exercises
const defaultExercises = [
    "Bench Press", "Incline Bench Press", "Push Ups", "Chest Fly",
    "Pull Ups", "Lat Pulldown", "Seated Row", "Deadlift",
    "Shoulder Press", "Lateral Raises", "Bicep Curls", "Hammer Curls",
    "Tricep Pushdown", "Squats", "Leg Press", "Leg Extension",
    "Leg Curl", "Calf Raises", "Plank", "Crunches"
];

// Display Exercise Suggestions
function showSuggestions() {
    const search = exerciseInput.value.trim().toLowerCase();
    suggestionsBox.innerHTML = "";

    if (!search) {
        suggestionsBox.classList.remove("show");
        return;
    }

    const matches = exerciseList.filter(exercise =>
        exercise.toLowerCase().includes(search)
    ).slice(0, 20);

    if (matches.length === 0) {
        suggestionsBox.classList.remove("show");
        return;
    }

    matches.forEach(exercise => {
        const option = document.createElement("button");
        option.type = "button";
        option.textContent = exercise;

        option.addEventListener("mousedown", event => {
            event.preventDefault();
            exerciseInput.value = exercise;
            suggestionsBox.classList.remove("show");
        });

        suggestionsBox.appendChild(option);
    });

    suggestionsBox.classList.add("show");
}

exerciseInput.addEventListener("input", showSuggestions);
exerciseInput.addEventListener("focus", showSuggestions);

document.addEventListener("click", event => {
    if (!event.target.closest(".exercise-box")) {
        suggestionsBox.classList.remove("show");
    }
});

// Store Unique Exercise Names
function displayExercises(exercises) {
    exerciseList = [...new Set(exercises)];
}

// Fetch Exercises from wger API
async function fetchExercises() {
    try {
        const response = await fetch(
            "https://wger.de/api/v2/exerciseinfo/?limit=100"
        );

        if (!response.ok) throw new Error("API request failed");

        const data = await response.json();

        const exercises = data.results
            .map(item => {
                const translation = item.translations.find(t => t.language === 2);
                return translation ? translation.name : null;
            })
            .filter(Boolean);

        if (exercises.length === 0) throw new Error("No exercises found");

        displayExercises(exercises);
    } catch (error) {
        console.error("Exercise API error:", error);
        displayExercises(defaultExercises);
    }
}

// Start Application
loadWorkouts();
renderWorkouts();
updateDashboard();
fetchExercises();