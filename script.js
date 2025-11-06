const urlInput = document.getElementById("urlInput");
const loadBtn = document.getElementById("loadBtn");
const clearBtn = document.getElementById("clearBtn");
const outputContainer = document.getElementById("outputContainer");
const themeToggle = document.getElementById("themeToggle");
const themeLabel = document.getElementById("themeLabel");
const copyBtn = document.getElementById("copyBtn");

const PROXY_BASE = "https://wolt-plwr.onrender.com/fetch?";
const FALLBACK_IMAGE = "https://via.placeholder.com/100?text=No+Image";

let allItems = [];
let allCategories = [];

/* ---------- FETCH PAGE ---------- */
async function fetchPage(url) {
  const resp = await fetch(PROXY_BASE + "url=" + encodeURIComponent(url));
  if (!resp.ok) throw new Error("Proxy fetch failed");
  return await resp.text();
}

/* ---------- HELPER ---------- */
function pickLargestFromSrcset(srcsetString) {
  if (!srcsetString) return null;
  const parts = srcsetString.split(",").map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  return parts[parts.length - 1].split(/\s+/)[0];
}

/* ---------- SCRAPE ---------- */
function extractItemsFromHTML(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const items = [];

  // grab all unique categories
  allCategories = Array.from(doc.querySelectorAll("h2.h129y4wz"))
    .map((el) => el.textContent.trim())
    .filter(Boolean);
  allCategories = [...new Set(allCategories)];

  // keep dish scraping unchanged
  const dishNodes = Array.from(doc.querySelectorAll("div.c7e1a2x"));
  dishNodes.forEach((dish) => {
    const name =
      dish.querySelector('h3[data-test-id="horizontal-item-card-header"]')
        ?.textContent.trim() || "";
    const description =
      dish.querySelector("p.du2tpot")?.textContent.trim() || "";
    const price =
      dish.querySelector('span[data-test-id="horizontal-item-card-price"]')
        ?.textContent.trim() || "";

    let imgUrl = FALLBACK_IMAGE;
    const card =
      dish.closest('[data-test-id="horizontal-item-card"]') ||
      dish.closest(".d1sxhxe1") ||
      dish.parentElement;

    if (card) {
      const imgEl =
        card.querySelector('img[data-test-id="horizontal-item-card-image"]') ||
        card.querySelector("img");
      if (imgEl) {
        const s =
          imgEl.getAttribute("srcset") || imgEl.getAttribute("imagesrcset");
        imgUrl =
          pickLargestFromSrcset(s) ||
          imgEl.getAttribute("src") ||
          imgEl.src ||
          FALLBACK_IMAGE;
      }
    }

    items.push({
      name: name || "(no name)",
      description,
      price,
      imgUrl: imgUrl || FALLBACK_IMAGE,
    });
  });

  return items;
}

/* ---------- COPY COLUMN ---------- */
function copyColumn(columnKey) {
  let values = "";
  if (columnKey === "categories") {
    // copy categories vertically (as a column)
    values = allCategories.join("\n");
  } else {
    values = allItems.map((item) => item[columnKey] || "").join("\n");
  }
  navigator.clipboard.writeText(values).then(
    () => alert(`Copied all ${columnKey}!`),
    (err) => alert("Copy failed: " + err)
  );
}

/* ---------- DISPLAY TABLE ---------- */
function displayItems(items) {
  outputContainer.innerHTML = "";

  if (!items.length && !allCategories.length) {
    outputContainer.textContent = "No items found.";
    return;
  }

  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";
  table.style.marginTop = "10px";
  table.style.tableLayout = "fixed";

  const headerRow = document.createElement("tr");
  const headers = [
    { label: "Categories", key: "categories" },
    { label: "Dish Name", key: "name" },
    { label: "Description", key: "description" },
    { label: "Prices", key: "price" },
    { label: "Image URL", key: "imgUrl" },
  ];

  // build header with copy buttons under the labels
  headers.forEach((h) => {
    const th = document.createElement("th");
    const title = document.createElement("span");
    title.textContent = h.label;
    th.appendChild(title);

    const btn = document.createElement("button");
    btn.textContent = "Copy column";
    btn.style.display = "block"; // puts button under label
    btn.style.marginTop = "4px";
    btn.style.fontSize = "11px";
    btn.style.padding = "2px 6px";
    btn.style.cursor = "pointer";
    btn.addEventListener("click", () => copyColumn(h.key));

    th.appendChild(btn);
    headerRow.appendChild(th);
  });
  table.appendChild(headerRow);

  // Row displaying all categories in one line
  if (allCategories.length) {
    const catRow = document.createElement("tr");
    headers.forEach((h, i) => {
      const td = document.createElement("td");
      if (i === 0) {
        td.textContent = allCategories.join(", ");
        td.style.fontWeight = "600";
      } else {
        td.textContent = "";
      }
      catRow.appendChild(td);
    });
    table.appendChild(catRow);
  }

  // Dish rows
  items.forEach((item) => {
    const row = document.createElement("tr");
    headers.forEach((h) => {
      const td = document.createElement("td");
      if (h.key === "categories") {
        td.textContent = "";
      } else {
        let val = item[h.key] || "";
        if (h.key === "price") {
          val = val.replace(",", "."); // convert comma to dot
        }

        if (h.key === "imgUrl" && val.startsWith("http")) {
          const link = document.createElement("a");
          link.href = val;
          link.textContent = val;
          link.target = "_blank";
          td.appendChild(link);
        } else {
          td.textContent = val;
        }
      }
      row.appendChild(td);
    });
    table.appendChild(row);
  });

  outputContainer.appendChild(table);
}

/* ---------- BUTTONS ---------- */
loadBtn.addEventListener("click", async () => {
  const url = urlInput.value.trim();
  if (!url) return alert("Please paste a Wolt restaurant URL first.");

  outputContainer.innerHTML = "Fetching page…";
  try {
    const html = await fetchPage(url);
    allItems = extractItemsFromHTML(html);
    displayItems(allItems);
  } catch (err) {
    outputContainer.innerHTML = "Error: " + err.message;
    console.error(err);
  }
});

clearBtn.addEventListener("click", () => {
  urlInput.value = "";
  outputContainer.innerHTML = "";
  allItems = [];
  allCategories = [];
});

copyBtn.addEventListener("click", () => {
  if (!allItems.length && !allCategories.length) return alert("Nothing to copy!");
  const allText = [
    "Categories:",
    allCategories.join("\n"),
    "",
    "Dishes:",
    allItems
      .map(
        (item) =>
          `${item.name}\t${item.description}\t${item.price.replace(",", ".")}\t${item.imgUrl}`
      )
      .join("\n"),
  ].join("\n");
  navigator.clipboard.writeText(allText);
  alert("Copied all data!");
});

/* ---------- THEME TOGGLE ---------- */
function applyTheme(isLight) {
  document.body.classList.toggle("light-mode", isLight);
  themeLabel.textContent = isLight ? "Light Mode" : "Dark Mode";
  themeToggle.checked = isLight;
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

themeToggle.addEventListener("change", () => {
  applyTheme(themeToggle.checked);
});

window.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("theme");
  const isLight = savedTheme === "light";
  applyTheme(isLight);
});

