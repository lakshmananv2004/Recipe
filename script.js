// Global variable to hold recipes loaded from backend
window.recipes = [];

// Load recipes from backend API and display
async function loadRecipes() {
  try {
    const response = await fetch('http://127.0.0.1:8000/api/recipes/');
    if (!response.ok) throw new Error('Failed to load recipes');
    const recipes = await response.json();
    window.recipes = recipes; // store globally for modals and reviews
    displayRecipes(recipes);
  } catch (err) {
    console.error(err);
  }
}

function displayRecipes(recipes) {
  const row = document.querySelector("#recipes .row");
  row.innerHTML = "";
  recipes.forEach((recipe, idx) => {
    const avgRating = getAverageRating(recipe.reviews);
    const starsHtml = renderStars(avgRating);
    const card = document.createElement("div");
    card.className = "col-md-4 mb-4";
    card.innerHTML = `
      <div class="card h-100">
        <img src="${recipe.image}" class="card-img-top" alt="${recipe.name}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${recipe.name}</h5>
          <div class="mb-2">Rating: ${starsHtml} (${recipe.reviews.length} review${recipe.reviews.length !== 1 ? 's' : ''})</div>
          <button class="btn btn-outline-info mb-2 view-details" data-idx="${idx}">View Details</button>
          <button class="btn btn-outline-secondary mt-auto review-btn" data-idx="${idx}">Reviews & Rate</button>
        </div>
      </div>
    `;
    row.appendChild(card);
  });
}

function showModal(recipe) {
  const modal = new bootstrap.Modal(document.getElementById("recipeModal"));
  document.querySelector("#recipeModal .modal-title").textContent = recipe.name;
  document.querySelector("#recipeModal .modal-body").innerHTML = `
    <img src="${recipe.image}" class="img-fluid rounded mb-2" alt="${recipe.name}">
    <h6>Ingredients:</h6>
    <ul>${recipe.ingredients.map((ing) => <li>${ing}</li>).join("")}</ul>
    <h6>Method:</h6>
    <p>${recipe.method}</p>
  `;
  modal.show();
}

function getAverageRating(reviews) {
  if (!reviews || reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return sum / reviews.length;
}

function renderStars(rating) {
  let fullStars = Math.floor(rating);
  let halfStar = rating - fullStars >= 0.5;
  let starsHtml = "";
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      starsHtml += '<span class="text-warning">★</span>';
    } else if (i === fullStars && halfStar) {
      starsHtml += '<span class="text-warning">☆</span>';
    } else {
      starsHtml += '<span class="text-secondary">☆</span>';
    }
  }
  return starsHtml;
}

function showReviewModal(idx) {
  const recipe = window.recipes[idx];
  const modal = new bootstrap.Modal(document.getElementById("reviewModal"));
  const reviewsHtml =
    recipe.reviews.length === 0
      ? "<p>No reviews yet.</p>"
      : recipe.reviews
        .map(
          (rev) =>
            <div class="mb-2"><strong>${renderStars(rev.rating)}</strong><br>${rev.text}</div>
        )
        .join("");
  document.querySelector("#reviewModal .modal-title").textContent = Reviews for ${ recipe.name };
    document.querySelector("#reviewModal .reviews-list").innerHTML = reviewsHtml;
  document.querySelector("#reviewModal #reviewText").value = "";
  document.querySelectorAll("#reviewModal .star-input").forEach((star) => {
    star.checked = false;
  });
  document.querySelector("#reviewModal").setAttribute("data-idx", idx);
  modal.show();
}

async function addReview() {
  const idx = Number(document.querySelector("#reviewModal").getAttribute("data-idx"));
  const rating = Number(document.querySelector('#reviewModal input[name="rating"]:checked')?.value || 0);
  const text = document.querySelector("#reviewModal #reviewText").value.trim();

  if (rating === 0) {
    alert("Please select a star rating.");
    return;
  }
  if (!text) {
    alert("Please write a review.");
    return;
  }

  const recipe = window.recipes[idx];
  const data = { rating, text, recipe: recipe.id };

  try {
    const response = await fetch('http://127.0.0.1:8000/api/reviews/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Failed to submit review');
    alert('Review submitted');
    loadRecipes();
    const modal = bootstrap.Modal.getInstance(document.getElementById("reviewModal"));
    modal.hide();
  } catch (err) {
    alert(err.message);
  }
}

document.addEventListener("click", function (e) {
  if (e.target.classList.contains("view-details")) {
    const idx = e.target.getAttribute("data-idx");
    showModal(window.recipes[idx]);
  }
  if (e.target.classList.contains("review-btn")) {
    const idx = e.target.getAttribute("data-idx");
    showReviewModal(idx);
  }
});

const reviewForm = document.getElementById("reviewForm");
if (reviewForm) {
  reviewForm.addEventListener("submit", function (event) {
    event.preventDefault();
    addReview();
  });
}

const form = document.getElementById("recipeForm");
if (form) {
  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const formData = new FormData();
    formData.append('name', document.getElementById("recipeName").value.trim());
    formData.append('ingredients', document.getElementById("recipeIngredients").value.trim());
    formData.append('method', document.getElementById("recipeMethod").value.trim());
    const imageInput = document.getElementById("recipeImage");
    if (imageInput.files.length > 0) {
      formData.append('image', imageInput.files[0]);
    } else {
      alert("Please select an image.");
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:8000/api/recipes/', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Failed to submit recipe');
      alert('Recipe added! Thank you.');
      form.reset();
      loadRecipes();
    } catch (err) {
      alert(err.message);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadRecipes();
});