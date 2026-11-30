
// Get HTML elements
const workoutForm = document.getElementById("workoutForm");
const exerciseInput = document.getElementById("exercise");
const muscleInput = document.getElementById("muscleGroup");
const setsInput = document.getElementById("sets");
const repsInput = document.getElementById("reps");
const weightInput = document.getElementById("weight");
const dateInput = document.getElementById("workoutDate");

const historyContainer = document.getElementById("workoutHistory");
const searchInput = document.getElementById("searchWorkout");
const filterInput = document.getElementById("filterMuscle");
const formMessage = document.getElementById("formMessage");
const suggestionsBox = document.getElementById("exerciseSuggestions");

const STORAGE_KEY = "fittrack_workouts";

let workouts = [];
let exerciseSuggestions = [];

// Get today's date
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


// Load workouts from LocalStorage
function loadWorkouts() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData) {
            const data = JSON.parse(savedData);

            if (Array.isArray(data)) {
                workouts = data.filter(workout =>
                    workout &&
                    workout.id &&
                    typeof workout.exercise === "string" &&
                    typeof workout.muscleGroup === "string" &&
                    Number.isFinite(Number(workout.sets)) &&
                    Number.isFinite(Number(workout.reps)) &&
                    Number.isFinite(Number(workout.weight)) &&
                    typeof workout.date === "string"
                );

                workouts = workouts.map(workout => ({
                    ...workout,
                    sets: Number(workout.sets),
                    reps: Number(workout.reps),
                    weight: Number(workout.weight)
                }));
            }
        }
    } catch (error) {
        console.error("Error loading workouts:", error);
        workouts = [];
    }
}


// Save workouts
function saveWorkouts() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
        return true;
    } catch (error) {
        console.error("Error saving workouts:", error);
        alert("Unable to save data. Browser storage may be full.");
        return false;
    }
}


// Calculate workout volume
function calculateVolume(workout) {
    return workout.sets * workout.reps * workout.weight;
}


// Update dashboard
function updateDashboard() {
    const totalSets = workouts.reduce(
        (sum, workout) => sum + workout.sets, 0
    );

    const totalVolume = workouts.reduce(
        (sum, workout) => sum + calculateVolume(workout), 0
    );

    document.getElementById("totalWorkouts").textContent =
        workouts.length;

    document.getElementById("totalSets").textContent =
        totalSets;

    document.getElementById("totalVolume").textContent =
        totalVolume.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });
}


// Display messages
function showMessage(message, type = "success") {
    formMessage.textContent = message;

    formMessage.style.color =
        type === "error" ? "#dc2626" : "#16a34a";
}


// Escape HTML content
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Add workout
function logWorkout(event) {
    event.preventDefault();

    const exercise = exerciseInput.value.trim();
    const muscleGroup = muscleInput.value;
    const sets = Number(setsInput.value);
    const reps = Number(repsInput.value);
    const weight = Number(weightInput.value);
    const date = dateInput.value;

    // Check input values
    if (
        !exercise ||
        !muscleGroup ||
        !date ||
        !Number.isInteger(sets) ||
        sets < 1 ||
        sets > 100 ||
        !Number.isInteger(reps) ||
        reps < 1 ||
        reps > 1000 ||
        !Number.isFinite(weight) ||
        weight < 0 ||
        weight > 10000
    ) {
        showMessage("Please enter valid workout details.", "error");
        return;
    }

    // Prevent future dates
    if (date > todayString) {
        showMessage("Future workout dates are not allowed.", "error");
        return;
    }

    // Check duplicate exercise
    const duplicate = workouts.some(workout =>
        workout.exercise.toLowerCase() === exercise.toLowerCase() &&
        workout.date === date
    );

    if (duplicate) {
        showMessage("This exercise is already added for this date.", "error");
        return;
    }

    // Create workout
    const workout = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        exercise: exercise,
        muscleGroup: muscleGroup,
        sets: sets,
        reps: reps,
        weight: weight,
        date: date
    };

    workouts.push(workout);

    // Save data
    if (!saveWorkouts()) {
        workouts.pop();
        return;
    }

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


// Submit form
workoutForm.addEventListener("submit", logWorkout);


// Display workout history
function renderWorkouts() {
    historyContainer.innerHTML = "";

    const search = searchInput.value.trim().toLowerCase();
    const muscle = filterInput.value;

    // Search and filter workouts
    const filtered = workouts.filter(workout => {
        const matchesSearch =
            workout.exercise.toLowerCase().includes(search);

        const matchesMuscle =
            muscle === "All" || workout.muscleGroup === muscle;

        return matchesSearch && matchesMuscle;
    });

    if (filtered.length === 0) {
        historyContainer.innerHTML = `
            <div class="empty-state">
                <h3>No workouts found</h3>
                <p>Add a workout or change your search filters.</p>
            </div>
        `;
        return;
    }

    // Group workouts by date
    const grouped = {};

    filtered.forEach(workout => {
        if (!grouped[workout.date]) {
            grouped[workout.date] = [];
        }

        grouped[workout.date].push(workout);
    });

    // Sort dates
    const sortedDates = Object.keys(grouped).sort(
        (a, b) => b.localeCompare(a)
    );

    sortedDates.forEach(date => {
        const dateGroup = document.createElement("div");
        dateGroup.className = "date-group";

        const heading = document.createElement("h3");
        heading.className = "date-title";

        const formattedDate = new Date(date + "T00:00:00");

        heading.textContent = formattedDate.toLocaleDateString(
            "en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );

        dateGroup.appendChild(heading);

        // Create workout cards
        grouped[date].forEach(workout => {
            const card = document.createElement("div");
            card.className = "workout-card";

            const volume = calculateVolume(workout);

            card.innerHTML = `
                <div class="workout-top">
                    <div>
                        <h3>${escapeHTML(workout.exercise)}</h3>
                        <span class="muscle-tag">
                            ${escapeHTML(workout.muscleGroup)}
                        </span>
                    </div>

                    <div class="card-actions">
                        <button class="action-btn delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(workout.id)}">
                            Delete
                        </button>
                    </div>
                </div>

                <div class="workout-info">
                    <div class="info-item">
                        <span>Sets</span>
                        <strong>${workout.sets}</strong>
                    </div>

                    <div class="info-item">
                        <span>Reps</span>
                        <strong>${workout.reps}</strong>
                    </div>

                    <div class="info-item">
                        <span>Weight</span>
                        <strong>${workout.weight} KG</strong>
                    </div>

                    <div class="info-item">
                        <span>Volume</span>
                        <strong class="volume-text">
                            ${volume.toLocaleString("en-IN", {
                                maximumFractionDigits: 2
                            })} KG
                        </strong>
                    </div>
                </div>

                <div class="card-actions card-update-actions">
                    <button class="action-btn"
                        data-action="addSet"
                        data-id="${escapeHTML(workout.id)}">
                        + Set
                    </button>

                    <button class="action-btn"
                        data-action="addRep"
                        data-id="${escapeHTML(workout.id)}">
                        + Rep
                    </button>
                </div>
            `;

            dateGroup.appendChild(card);
        });

        historyContainer.appendChild(dateGroup);
    });
}


// Update sets and reps
function updateWorkout(id, type) {
    const workout = workouts.find(item => item.id === id);

    if (!workout) return;

    if (type === "addSet") {
        if (workout.sets >= 100) {
            alert("Maximum set limit reached!");
            return;
        }

        workout.sets++;
    }

    if (type === "addRep") {
        if (workout.reps >= 1000) {
            alert("Maximum rep limit reached!");
            return;
        }

        workout.reps++;
    }

    if (!saveWorkouts()) {
        return;
    }

    renderWorkouts();
    updateDashboard();
}


// Delete one workout
function deleteWorkout(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this workout?"
    );

    if (!confirmDelete) return;

    const oldWorkouts = [...workouts];

    workouts = workouts.filter(item => item.id !== id);

    if (!saveWorkouts()) {
        workouts = oldWorkouts;
        return;
    }

    renderWorkouts();
    updateDashboard();
}


// Handle workout buttons
historyContainer.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "delete") {
        deleteWorkout(id);
    } else if (action === "addSet" || action === "addRep") {
        updateWorkout(id, action);
    }
});


// Search workouts
searchInput.addEventListener("input", renderWorkouts);


// Filter muscle group
filterInput.addEventListener("change", renderWorkouts);


// Clear all workouts
document.getElementById("clearAll").addEventListener("click", () => {
    if (workouts.length === 0) {
        alert("No workouts to clear!");
        return;
    }

    if (confirm("Are you sure you want to delete all workouts?")) {
        const oldWorkouts = [...workouts];

        workouts = [];

        if (!saveWorkouts()) {
            workouts = oldWorkouts;
            return;
        }

        renderWorkouts();
        updateDashboard();
    }
});


// Exercise suggestions
const fallbackExercises = [
    "Bench Press",
    "Incline Bench Press",
    "Push Ups",
    "Chest Fly",
    "Pull Ups",
    "Lat Pulldown",
    "Seated Row",
    "Deadlift",
    "Shoulder Press",
    "Lateral Raises",
    "Bicep Curls",
    "Hammer Curls",
    "Tricep Pushdown",
    "Squats",
    "Leg Press",
    "Leg Extension",
    "Leg Curl",
    "Calf Raises",
    "Plank",
    "Crunches"
];


// Show exercise suggestions
function showExerciseSuggestions() {
    const search = exerciseInput.value.trim().toLowerCase();

    suggestionsBox.innerHTML = "";

    if (!search) {
        suggestionsBox.classList.remove("show");
        return;
    }

    const matches = exerciseSuggestions.filter(exercise =>
        exercise.toLowerCase().includes(search)
    ).slice(0, 20);

    if (matches.length === 0) {
        suggestionsBox.classList.remove("show");
        return;
    }

    matches.forEach(exercise => {
        const option = document.createElement("button");

        option.type = "button";
        option.className = "suggestion-item";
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


// Search while typing
exerciseInput.addEventListener("input", showExerciseSuggestions);
exerciseInput.addEventListener("focus", showExerciseSuggestions);


// Close suggestions when clicking outside
document.addEventListener("click", event => {
    if (!event.target.closest(".exercise-search")) {
        suggestionsBox.classList.remove("show");
    }
});


// Store exercise names
function displayExercises(exercises) {
    exerciseSuggestions = [...new Set(exercises)];
}


// Fetch exercises from wger API

async function fetchExercises(){
    try{
        const response=await fetch(
            "https://wger.de/api/v2/exerciseinfo/?limit=100"
        );

        if(!response.ok){
            throw new Error("API request failed: "+response.status);
        }

        const data=await response.json();

        const exercises=data.results
            .map(item=>{
                const translation=item.translations.find(
                    t=>t.language===2
                );

                return translation ? translation.name : null;
            })
            .filter(name=>name);

        if(exercises.length===0){
            throw new Error("No exercises found");
        }

        displayExercises(exercises);

        console.log("Exercises loaded from API:",exercises.length);

    }catch(error){
        console.error("Exercise API error:",error);

        displayExercises(fallbackExercises);

        console.log("Using default exercise list.");
    }
}



// Rest Timer
let timerDuration = 90;
let timeLeft = 90;
let timerInterval = null;


// Convert seconds into minutes and seconds
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return String(minutes).padStart(2, "0") + ":" +
        String(remaining).padStart(2, "0");
}


// Update timer display
function updateTimerDisplay() {
    document.getElementById("timerDisplay").textContent =
        formatTime(timeLeft);
}


// Start timer
function startTimer() {
    if (timerInterval !== null) return;

    if (timeLeft <= 0) {
        timeLeft = timerDuration;
        updateTimerDisplay();
    }

    document.getElementById("timerMessage").textContent =
        "Rest timer running...";

    timerInterval = setInterval(() => {
        timeLeft--;

        updateTimerDisplay();

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;

            document.getElementById("timerMessage").textContent =
                "Rest completed! Get ready for your next set.";

            alert("Rest time completed! Time to train.");
        }
    }, 1000);
}


// Pause timer
function pauseTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;

        document.getElementById("timerMessage").textContent =
            "Timer paused.";
    }
}


// Reset timer
function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;

    timeLeft = timerDuration;

    updateTimerDisplay();

    document.getElementById("timerMessage").textContent =
        "Timer reset. Ready for your next set?";
}


// Select timer duration
document.querySelectorAll(".time-btn").forEach(button => {
    button.addEventListener("click", () => {
        clearInterval(timerInterval);
        timerInterval = null;

        timerDuration = Number(button.dataset.time);
        timeLeft = timerDuration;

        document.querySelectorAll(".time-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        updateTimerDisplay();

        document.getElementById("timerMessage").textContent =
            "Rest duration selected.";
    });
});


// Timer buttons
document.getElementById("startTimer").addEventListener("click", startTimer);
document.getElementById("pauseTimer").addEventListener("click", pauseTimer);
document.getElementById("resetTimer").addEventListener("click", resetTimer);


// Start application
loadWorkouts();
renderWorkouts();
updateDashboard();
updateTimerDisplay();
fetchExercises();
