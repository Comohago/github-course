const monthNames = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});
const amountInputs = [...document.querySelectorAll(".amount-input")];
const formMessage = document.querySelector("#form-message");
const chartMessage = document.querySelector("#chart-message");
const chartCanvas = document.querySelector("#budget-chart");
const chartTab = document.querySelector("#chart-tab");
let budgetChart;

function parseAmount(value) {
  const trimmedValue = value.trim();

  if (trimmedValue === "") {
    return 0;
  }

  if (!/^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(trimmedValue)) {
    return null;
  }

  const amount = Number(trimmedValue.replace(",", "."));
  const cents = Math.round(amount * 100);
  return Number.isFinite(amount) && Number.isSafeInteger(cents) ? cents : null;
}

function getInputError(input, amount) {
  if (amount !== null) {
    return "";
  }

  const message = input.value.trim().startsWith("-")
    ? "Les montants négatifs ne sont pas acceptés."
    : "Saisissez un montant valide avec deux décimales maximum.";

  input.setAttribute("aria-invalid", "true");
  input.setCustomValidity(message);
  return message;
}

function setInputValid(input) {
  input.removeAttribute("aria-invalid");
  input.setCustomValidity("");
}

function collectAmounts() {
  const amounts = Array.from({ length: monthNames.length }, () => ({
    income: 0,
    expense: 0,
  }));
  const rowErrors = Array.from({ length: monthNames.length }, () => []);
  let hasInvalidInput = false;

  for (const input of amountInputs) {
    const amount = parseAmount(input.value);
    if (amount === null) {
      rowErrors[Number(input.dataset.month)].push(getInputError(input, amount));
      hasInvalidInput = true;
      continue;
    }

    setInputValid(input);
    amounts[Number(input.dataset.month)][input.dataset.kind] = amount;
  }

  rowErrors.forEach((errors, monthIndex) => {
    document.querySelector(`#error-${monthIndex}`).textContent = [
      ...new Set(errors),
    ].join(" ");
  });

  return hasInvalidInput ? null : amounts;
}

function formatCents(cents) {
  return currencyFormatter.format(cents / 100);
}

function renderSummary(amounts) {
  const incomeTotal = amounts.reduce((sum, month) => sum + month.income, 0);
  const expenseTotal = amounts.reduce((sum, month) => sum + month.expense, 0);

  document.querySelector("#income-total").textContent = formatCents(incomeTotal);
  document.querySelector("#expense-total").textContent = formatCents(expenseTotal);
  document.querySelector("#balance-total").textContent = formatCents(
    incomeTotal - expenseTotal,
  );
}

function createChart(amounts) {
  if (typeof Chart === "undefined") {
    chartMessage.textContent =
      "Le graphique est indisponible : la bibliothèque Chart.js n’a pas pu être chargée. Vérifiez votre connexion internet.";
    return;
  }

  chartMessage.textContent = "";
  budgetChart = new Chart(chartCanvas, {
    type: "bar",
    data: {
      labels: monthNames,
      datasets: [
        {
          label: "Recettes",
          data: amounts.map((month) => month.income / 100),
          backgroundColor: "#2d9164",
          borderRadius: 5,
          maxBarThickness: 24,
        },
        {
          label: "Dépenses",
          data: amounts.map((month) => month.expense / 100),
          backgroundColor: "#e99a6e",
          borderRadius: 5,
          maxBarThickness: 24,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            usePointStyle: true,
            pointStyle: "circle",
            padding: 22,
            color: "#65736a",
            font: {
              family: '"DM Sans", sans-serif',
              size: 12,
            },
          },
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.dataset.label} : ${currencyFormatter.format(context.parsed.y)}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
          ticks: {
            color: "#89958d",
            maxRotation: 0,
            autoSkip: true,
          },
          border: {
            display: false,
          },
        },
        y: {
          beginAtZero: true,
          grid: {
            color: "#edf1ee",
          },
          ticks: {
            color: "#89958d",
            callback(value) {
              return currencyFormatter.format(Number(value));
            },
          },
          border: {
            display: false,
          },
        },
      },
    },
  });
}

function renderDashboard() {
  const amounts = collectAmounts();
  if (amounts === null) {
    formMessage.textContent =
      "Corrigez les montants signalés pour actualiser les totaux et le graphique.";
    if (budgetChart) {
      chartMessage.textContent =
        "Graphique non actualisé : corrigez les montants signalés dans l’onglet Données.";
    }
    return;
  }

  formMessage.textContent = "";
  renderSummary(amounts);

  if (budgetChart) {
    chartMessage.textContent = "";
    budgetChart.data.datasets[0].data = amounts.map(
      (month) => month.income / 100,
    );
    budgetChart.data.datasets[1].data = amounts.map(
      (month) => month.expense / 100,
    );
    budgetChart.update();
  } else if (!chartMessage.textContent) {
    createChart(amounts);
  }
}

function activateTab(tab) {
  const tabs = [...document.querySelectorAll('[role="tab"]')];

  for (const currentTab of tabs) {
    const isActive = currentTab === tab;
    currentTab.setAttribute("aria-selected", String(isActive));
    currentTab.tabIndex = isActive ? 0 : -1;
    currentTab.classList.toggle("is-active", isActive);
    document
      .querySelector(`#${currentTab.getAttribute("aria-controls")}`)
      .toggleAttribute("hidden", !isActive);
  }

  if (tab === chartTab) {
    if (!budgetChart && !chartMessage.textContent) {
      const amounts = collectAmounts();
      if (amounts !== null) {
        createChart(amounts);
      }
    }
    budgetChart?.resize();
  }
}

for (const input of amountInputs) {
  input.addEventListener("input", renderDashboard);
}

for (const tab of document.querySelectorAll('[role="tab"]')) {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (event) => {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const activeIndex = tabs.indexOf(tab);
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (activeIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (activeIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    tabs[nextIndex].focus();
    activateTab(tabs[nextIndex]);
  });
}

renderDashboard();
