(() => {
  "use strict";
  const LIVE_URL = "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/";
  const search = document.getElementById("offline-search");
  const list = document.getElementById("offline-products");
  const note = document.getElementById("offline-note");
  const count = document.getElementById("catalogue-count");
  const retry = document.getElementById("retry-connection");
  const heldList = document.getElementById("offline-held-categories");
  let products = [];

  function appendText(parent, tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = String(value ?? "");
    parent.appendChild(node);
    return node;
  }

  function render() {
    const query = String(search.value || "").trim().toLocaleLowerCase();
    const matched = products.filter((product) => {
      const haystack = [product.name, product.nameHi, product.category, product.packSize].join(" ").toLocaleLowerCase();
      return !query || haystack.includes(query);
    });
    count.textContent = matched.length + " / " + products.length;
    list.replaceChildren();
    if (!matched.length) {
      appendText(list, "div", "empty-state", "No saved products match this search.");
      return;
    }
    matched.slice(0, 80).forEach((product) => {
      const card = appendText(list, "article", "product-card", "");
      const details = appendText(card, "div", "", "");
      appendText(details, "h3", "", product.name);
      appendText(details, "p", "meta", [product.category, product.packSize].filter(Boolean).join(" · "));
      const flags = appendText(details, "div", "product-flags", "");
      if (product.heldCategory) appendText(flags, "span", "flag held", "Held — not orderable");
      if (product.priceReviewRequired) appendText(flags, "span", "flag review", "Price review required");
      if (product.sourceStatus === "NR_UNVERIFIED") appendText(flags, "span", "flag review", "Source unverified");
      if (product.status !== "VERIFIED" && !product.heldCategory && !product.priceReviewRequired) {
        appendText(flags, "span", "flag", "Details not verified");
      }
      const price = appendText(card, "div", "product-price", "");
      appendText(price, "del", "", "MRP ₹" + Number(product.mrp).toLocaleString("en-IN"));
      appendText(price, "strong", "", "₹" + Number(product.offerPrice).toLocaleString("en-IN"));
    });
    if (matched.length > 80) appendText(list, "p", "muted", "Showing first 80 matches. Refine your search.");
  }

  search.addEventListener("input", render);
  retry.addEventListener("click", () => {
    retry.disabled = true;
    retry.textContent = "Checking connection…";
    window.location.replace(LIVE_URL);
  });
  window.addEventListener("online", () => {
    note.textContent = "Connection detected. Retry to open the live store.";
  });

  fetch("./offline-catalog.json", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Offline catalogue is unavailable.");
      return response.json();
    })
    .then((snapshot) => {
      if (snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.products) || snapshot.products.length !== 147 ||
          !Array.isArray(snapshot.heldCategories) || snapshot.heldCategories.length !== 4) {
        throw new Error("The saved catalogue failed its integrity check.");
      }
      heldList.replaceChildren();
      snapshot.heldCategories.forEach((category) => {
        const card = appendText(heldList, "article", "held-category-card", "");
        appendText(card, "strong", "", category.name);
        appendText(card, "span", "held-category-count", category.selectorEntries + " selector entries · " + category.capturedRows + " captured rows");
        appendText(card, "span", "flag held", "Held for review · not orderable");
      });
      products = snapshot.products;
      note.textContent = "147 saved SKUs · catalogue only · read-only while offline";
      render();
    })
    .catch(() => {
      count.textContent = "Unavailable";
      note.textContent = "The bundled catalogue could not be read. Retry the live store when connected.";
      appendText(list, "div", "empty-state", "No offline catalogue is available on this build.");
    });
})();
