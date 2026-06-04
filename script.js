console.log("論理エンジン、起動しました");

let journalLedger = JSON.parse(localStorage.getItem("my_ledger")) || [];
let editingId = null; 

// ==========================================
// 💡 リベ大「4つの敵」完全網羅マスタ
// ==========================================
const accountMaster = {
    // --- 資産・負債 ---
    "普通預金": { element: "資産" },
    "現金": { element: "資産" },
    "クレジットカード": { element: "負債" },
    "未払金": { element: "負債" },

    // --- 収益 ---
    "給与": { element: "収益" },
    "雑収入": { element: "収益" },

    // --- 敵1：毎月×固定費 ---
    "住居費": { element: "費用", type: "固定費" },
    "水道光熱費": { element: "費用", type: "固定費" },
    "社会保険料": { element: "費用", type: "固定費" },
    "生命保険料": { element: "費用", type: "固定費" },
    "通信費": { element: "費用", type: "固定費" },
    "教育費(固定)": { element: "費用", type: "固定費" },
    "サブスク費": { element: "費用", type: "固定費" },

    // --- 敵2：毎月×変動費 ---
    "食費": { element: "費用", type: "変動費" },
    "日用品費": { element: "費用", type: "変動費" },
    "被服費": { element: "費用", type: "変動費" },
    "美容費": { element: "費用", type: "変動費" },
    "医療費": { element: "費用", type: "変動費" },
    "交通費": { element: "費用", type: "変動費" },
    "ガソリン費": { element: "費用", type: "変動費" },
    "交際費": { element: "費用", type: "変動費" },
    "娯楽費": { element: "費用", type: "変動費" },

    // --- 敵3：不定期×固定費 ---
    "税金": { element: "費用", type: "固定費" },
    "火災保険料": { element: "費用", type: "固定費" },
    "自動車保険料": { element: "費用", type: "固定費" },
    "年会費": { element: "費用", type: "固定費" },
    "車検費": { element: "費用", type: "固定費" },
    "教育費(不定期)": { element: "費用", type: "固定費" },

    // --- 敵4：不定期×変動費 ---
    "家電・家具": { element: "費用", type: "変動費" },
    "車購入・諸経費": { element: "費用", type: "変動費" },
    "旅行": { element: "費用", type: "変動費" },
    "冠婚葬祭": { element: "費用", type: "変動費" },
    "卒業入学費用": { element: "費用", type: "変動費" },
    "病気やケガの治療費": { element: "費用", type: "変動費" },
    "引越し": { element: "費用", type: "変動費" }
};

function computeBalances() {
    let balances = {};
    for (let i = 0; i < journalLedger.length; i++) {
        let entry = journalLedger[i];
        let debAcc = entry.debit.account;
        let debAmt = entry.debit.amount;
        let crAcc = entry.credit.account;
        let crAmt = entry.credit.amount;

        if (!balances[debAcc]) { balances[debAcc] = 0; }
        balances[debAcc] += debAmt;
        if (!balances[crAcc]) { balances[crAcc] = 0; }
        balances[crAcc] -= crAmt;
    }
    return balances;
}

// ==========================================
// 💡 歯抜け解消＆区分表示対応の描画エンジン
// ==========================================
function renderStatements() {
    let balances = computeBalances();

    // --- 1. データを各グループに仕分け・集計 ---
    let assets = [];      let totalAsset = 0;
    let liabilities = []; let totalLiab = 0;
    let fixedExpenses = [];   let totalFixed = 0;
    let variableExpenses = []; let totalVariable = 0;
    let revenues = [];    let totalRevenue = 0;

    for (let name in balances) {
        let amt = balances[name];
        if (amt === 0) continue; 

        let info = accountMaster[name];
        if (!info) continue;

        if (info.element === "資産") {
            assets.push({ name: name, amt: amt });
            totalAsset += amt;
        } else if (info.element === "負債") {
            liabilities.push({ name: name, amt: -amt }); 
            totalLiab += (-amt);
        } else if (info.element === "収益") {
            revenues.push({ name: name, amt: -amt }); 
            totalRevenue += (-amt);
        } else if (info.element === "費用") {
            if (info.type === "固定費") {
                fixedExpenses.push({ name: name, amt: amt });
                totalFixed += amt;
            } else {
                variableExpenses.push({ name: name, amt: amt });
                totalVariable += amt;
            }
        }
    }

    let totalExpense = totalFixed + totalVariable;
    let netIncome = totalRevenue - totalExpense;

    // --- 2. 貸借対照表(B/S)の「歯抜けなし」左右連動組み立て ---
    let bsRows = document.getElementById("bs-rows");
    bsRows.innerHTML = "";

    let creditSide = [...liabilities];
    if (netIncome >= 0) {
        creditSide.push({ name: "（当期純利益）", amt: netIncome, isIncome: true });
    }
    let debitSide = [...assets];
    if (netIncome < 0) {
        debitSide.push({ name: "（当期純損失）", amt: -netIncome, isLoss: true });
    }

    let bsMaxRows = Math.max(debitSide.length, creditSide.length);
    for (let i = 0; i < bsMaxRows; i++) {
        let deb = debitSide[i] || { name: "", amt: "" };
        let cr = creditSide[i] || { name: "", amt: "" };

        let debStyle = deb.isLoss ? 'style="color:#e11d48; font-weight:bold;"' : '';
        let crStyle = cr.isIncome ? 'style="color:#16a34a; font-weight:bold;"' : '';

        bsRows.innerHTML += `
            <tr>
                <td ${debStyle}>${deb.name}</td>
                <td class="num" ${debStyle}>${deb.amt !== "" ? deb.amt.toLocaleString() : ""}</td>
                <td ${crStyle}>${cr.name}</td>
                <td class="num" ${crStyle}>${cr.amt !== "" ? cr.amt.toLocaleString() : ""}</td>
            </tr>
        `;
    }

    let finalBsTotalDebit = totalAsset + (netIncome < 0 ? -netIncome : 0);
    let finalBsTotalCredit = totalLiab + (netIncome >= 0 ? netIncome : 0);
    document.getElementById("bs-total-debit").innerText = finalBsTotalDebit.toLocaleString();
    document.getElementById("bs-total-credit").innerText = finalBsTotalCredit.toLocaleString();


    // --- 3. 損益計算書(P/L)の「固定・変動 区分」＆「歯抜けなし」組み立て ---
    let plRows = document.getElementById("pl-rows");
    plRows.innerHTML = "";

    let plDebitSide = [];
    if (fixedExpenses.length > 0) {
        plDebitSide.push({ name: "固定費", amt: "", isHeader: true });
        plDebitSide.push(...fixedExpenses);
        plDebitSide.push({ name: "　小計 (固定費)", amt: totalFixed, isSubtotal: true });
    }
    if (variableExpenses.length > 0) {
        plDebitSide.push({ name: "変動費", amt: "", isHeader: true });
        plDebitSide.push(...variableExpenses);
        plDebitSide.push({ name: "　小計 (変動費)", amt: totalVariable, isSubtotal: true });
    }
    if (netIncome >= 0) {
        plDebitSide.push({ name: "（当期純利益）", amt: netIncome, isIncome: true });
    }

    let plCreditSide = [];
    if (revenues.length > 0) {
        plCreditSide.push({ name: "収益", amt: "", isHeader: true });
        plCreditSide.push(...revenues);
    }
    if (netIncome < 0) {
        plCreditSide.push({ name: "（当期純損失）", amt: -netIncome, isLoss: true });
    }

    let plMaxRows = Math.max(plDebitSide.length, plCreditSide.length);
    for (let i = 0; i < plMaxRows; i++) {
        let deb = plDebitSide[i] || { name: "", amt: "" };
        let cr = plCreditSide[i] || { name: "", amt: "" };

        let debClass = deb.isHeader ? 'class="section-title"' : '';
        let crClass = cr.isHeader ? 'class="section-title"' : '';

        let debStyle = deb.isSubtotal ? 'style="font-weight:600; background-color:#f8fafc;"' : deb.isIncome ? 'style="color:#16a34a; font-weight:bold;"' : '';
        let crStyle = cr.isLoss ? 'style="color:#e11d48; font-weight:bold;"' : '';

        plRows.innerHTML += `
            <tr ${debClass || crClass ? 'class="section-title"' : ''}>
                <td ${debStyle}>${deb.name}</td>
                <td class="num" ${debStyle}>${deb.amt !== "" ? deb.amt.toLocaleString() : ""}</td>
                <td ${crStyle}>${cr.name}</td>
                <td class="num" ${crStyle}>${cr.amt !== "" ? cr.amt.toLocaleString() : ""}</td>
            </tr>
        `;
    }

    let finalPlTotal = Math.max(totalExpense, totalRevenue);
    document.getElementById("pl-total-debit").innerText = finalPlTotal.toLocaleString();
    document.getElementById("pl-total-credit").innerText = finalPlTotal.toLocaleString();

    // --- 4. 仕訳帳（履歴一覧）の更新 ---
    let journalRows = document.getElementById("journal-rows");
    if (journalRows) {
        journalRows.innerHTML = "";
        for (let entry of journalLedger) {
            let desc = entry.description || "";
            journalRows.innerHTML += `
            <tr>
                <td>${entry.id}</td>
                <td style="color: #64748b;">${entry.date}</td>
                <td style="text-align: left; padding-left: 15px; font-weight: 500;">${desc}</td>
                <td><span class="side-badge badge-deb">借</span>${entry.debit.account}</td>
                <td class="num" style="padding-right: 15px;">${entry.debit.amount.toLocaleString()}</td>
                <td><span class="side-badge badge-cr">貸</span>${entry.credit.account}</td>
                <td class="num" style="padding-right: 15px;">${entry.credit.amount.toLocaleString()}</td>
                <td>
                    <button onclick="editEntry(${entry.id})" class="btn-edit">編集</button>
                </td>
            </tr>
          `;
        }
    }
}

// ==========================================
// 💡 その他のボタン処理・共通ロジック
// ==========================================
function clearAllData() {
    localStorage.removeItem("my_ledger");
    localStorage.removeItem("last_processed_month");
    location.reload();
}

document.getElementById("btn-submit").addEventListener("click", function () {
    let date = document.getElementById("input-date").value;
    let desc = document.getElementById("input-desc").value;
    let debAcc = document.getElementById("input-deb-acc").value;
    let debAmt = Number(document.getElementById("input-deb-amt").value); 
    let crAcc = document.getElementById("input-cr-acc").value;
    let crAmt = Number(document.getElementById("input-cr-amt").value);

    if (!debAcc || !crAcc || debAmt <= 0 || crAmt <= 0) {
        alert("科目と金額を正しく入力してください。");
        return;
    }
    if (debAmt !== crAmt) {
        alert("【貸借不一致エラー】借方と貸方の金額を一致させてください！");
        return;
    }

    if (editingId !== null) {
        let targetEntry = journalLedger.find(entry => entry.id === editingId);
        if (targetEntry) {
            targetEntry.date = date;
            targetEntry.description = desc;
            targetEntry.debit.account = debAcc;
            targetEntry.debit.amount = debAmt;
            targetEntry.credit.account = crAcc;
            targetEntry.credit.amount = crAmt;
        }
        editingId = null;
        document.getElementById("btn-submit").innerText = "仕訳登録";
    } else {
        let nextId = 1;
        if (journalLedger.length > 0) {
            nextId = journalLedger[journalLedger.length - 1].id + 1;
        }
        let entry = {
            id: nextId, date: date, description: desc,
            debit: { account: debAcc, amount: debAmt },
            credit: { account: crAcc, amount: crAmt }
        };
        journalLedger.push(entry);
    }

    localStorage.setItem("my_ledger", JSON.stringify(journalLedger));
    renderStatements();

    document.getElementById("input-desc").value = "";
    document.getElementById("input-deb-amt").value = "";
    document.getElementById("input-cr-amt").value = "";
    document.getElementById("input-deb-acc").value = "";
    document.getElementById("input-cr-acc").value = "";
});

document.getElementById("btn-reset").addEventListener("click", function () {
    if (confirm("本当にすべての仕訳データを削除して初期化しますか？")) {
        clearAllData();
    }
});

function editEntry(targetId) {
    let targetEntry = journalLedger.find(entry => entry.id === targetId);
    if (!targetEntry) return;
    
    editingId = targetId; 
    document.getElementById("btn-submit").innerText = "変更を保存";
    document.getElementById("input-date").value = targetEntry.date;
    document.getElementById("input-desc").value = targetEntry.description || "";
    document.getElementById("input-deb-acc").value = targetEntry.debit.account;
    document.getElementById("input-deb-amt").value = targetEntry.debit.amount;
    document.getElementById("input-cr-acc").value = targetEntry.credit.account;
    document.getElementById("input-cr-amt").value = targetEntry.credit.amount;
}

// ==========================================
// ⏱️ 自動月次決算・監視ロジック
// ==========================================
function executeMonthlyClosing(year, month) {
    console.log(`【自動決算】${year}年${month}月期の処理を開始...`);
    let element = document.getElementById("report-area");
    let opt = {
        margin: 10, filename: `${year}年${month}月期_家計財務諸表.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save().then(() => {
        localStorage.removeItem("my_ledger");
        journalLedger = [];
        localStorage.setItem("last_processed_month", `${year}-${month}`);
        renderStatements();
        alert(`${year}年${month}月期の自動決算が完了し、PDFが保存されました！`);
    });
}

function checkClosingTiming() {
    let now = new Date();
    let currentYear = now.getFullYear();
    let currentMonth = now.getMonth() + 1;
    let currentDate = now.getDate();
    let currentHour = now.getHours();
    let currentMinute = now.getMinutes();

    let lastDayOfThisMonth = new Date(currentYear, currentMonth, 0).getDate();
    let lastProcessed = localStorage.getItem("last_processed_month") || "";

    if (currentDate === lastDayOfThisMonth && currentHour === 23 && currentMinute === 59) {
        if (lastProcessed !== `${currentYear}-${currentMonth}`) {
            executeMonthlyClosing(currentYear, currentMonth);
            return;
        }
    }
    if (journalLedger.length > 0) {
        let oldestDateStr = journalLedger[0].date;
        if (oldestDateStr) {
            let oldestDate = new Date(oldestDateStr);
            let ledgerYear = oldestDate.getFullYear();
            let ledgerMonth = oldestDate.getMonth() + 1;

            if (ledgerYear < currentYear || (ledgerYear === currentYear && ledgerMonth < currentMonth)) {
                if (lastProcessed !== `${ledgerYear}-${ledgerMonth}`) {
                    executeMonthlyClosing(ledgerYear, ledgerMonth);
                }
            }
        }
    }
}

checkClosingTiming();
setInterval(checkClosingTiming, 30000);