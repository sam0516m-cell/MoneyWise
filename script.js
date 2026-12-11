(() => {
  "use strict";
  const STORAGE_KEY = "moneywise_iaib_2026_v1";
  const THEME_KEY = "moneywise_theme_v1";
  const CURRENCY_KEY = "moneywise_currency_v1";
  const CURRENCY_LOCALES = {INR:"en-IN",USD:"en-US",EUR:"de-DE",GBP:"en-GB",CAD:"en-CA",AUD:"en-AU",SGD:"en-SG",AED:"en-AE",JPY:"ja-JP"};
  let selectedCurrency = (()=>{try{const c=localStorage.getItem(CURRENCY_KEY);return Object.hasOwn(CURRENCY_LOCALES,c)?c:"INR";}catch{return "INR";}})();
  const CATEGORIES = {
    income: ["Pocket money", "Gift", "Allowance", "Other income"],
    expense: ["Food & snacks", "Travel", "Books & stationery", "Entertainment", "Shopping", "Other expense"]
  };
  const COLORS = ["#2d8052","#79b88a","#e4ae54","#6c91bd","#b47caa","#dc8277","#8c9b91"];
  const $ = id => document.getElementById(id);
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const parseDate = value => {
    const [y,m,d] = String(value).split("-").map(Number);
    return new Date(y,m-1,d);
  };
  const dayDiff = (a,b) => Math.round((parseDate(b)-parseDate(a))/86400000);
  const money = n => new Intl.NumberFormat(CURRENCY_LOCALES[selectedCurrency]||"en-IN",{style:"currency",currency:selectedCurrency,maximumFractionDigits:selectedCurrency==="JPY"?0:2}).format(Number(n)||0);
  const currencySymbol = () => new Intl.NumberFormat(CURRENCY_LOCALES[selectedCurrency]||"en-IN",{style:"currency",currency:selectedCurrency,currencyDisplay:"narrowSymbol",maximumFractionDigits:0}).formatToParts(0).find(part=>part.type==="currency")?.value || selectedCurrency;
  function applyCurrency(){
    const symbol=currencySymbol();
    document.querySelectorAll("[data-currency-symbol]").forEach(el=>el.textContent=symbol);
    if($("currencyPreview"))$("currencyPreview").textContent=symbol;
    if($("currencySelect"))$("currencySelect").value=selectedCurrency;
    renderAll();
  }
  function setCurrency(code){
    if(!Object.hasOwn(CURRENCY_LOCALES,code))return;
    selectedCurrency=code;
    try{localStorage.setItem(CURRENCY_KEY,code);}catch(error){showToast("Currency preference could not be saved in this browser.");}
    applyCurrency();showToast(`Currency display changed to ${code}. Amounts were not converted.`);
  }
  const safeText = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const validISODate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const [year, month, day] = value.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return !Number.isNaN(d.getTime()) &&
      d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
  };
  const defaultState = () => ({transactions:[],goal:{name:"Headphones",target:2000,date:""},budget:0,profileName:"MoneyWise User"});
  let state = loadState();
  function loadState(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const data = JSON.parse(raw);
      return {
        transactions: Array.isArray(data.transactions) ? data.transactions.filter(t => t && typeof t.id==="string" && ["income","expense"].includes(t.type) && Number.isFinite(Number(t.amount)) && Number(t.amount)>0 && validISODate(t.date)) : [],
        goal: data.goal && typeof data.goal==="object" ? data.goal : defaultState().goal,
        budget: Number(data.budget)||0,
        profileName: typeof data.profileName === "string" && data.profileName.trim() ? data.profileName.trim().slice(0,28) : "MoneyWise User"
      };
    } catch { return defaultState(); }
  }
  function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function totals(){
    const income=state.transactions.filter(t=>t.type==="income").reduce((s,t)=>s+Number(t.amount),0);
    const expense=state.transactions.filter(t=>t.type==="expense").reduce((s,t)=>s+Number(t.amount),0);
    return {income,expense,balance:income-expense};
  }
  function sortedTransactions(){ return [...state.transactions].sort((a,b)=>b.date.localeCompare(a.date) || (Number(b.createdAt)||0)-(Number(a.createdAt)||0)); }
  function showToast(message){
    const el=$("toast"); el.textContent=message; el.classList.add("show");
    clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>el.classList.remove("show"),2600);
  }
  function setActivePage(page){
    document.querySelectorAll(".page-section").forEach(s=>s.classList.toggle("active",s.id===page));
    document.querySelectorAll("[data-nav]").forEach(a=>a.classList.toggle("active",a.dataset.nav===page));
    const link=document.querySelector(`[data-nav="${page}"]`);
    $("pageTitle").textContent=link ? link.textContent.trim().replace(/^[^\w]+/,"") : "Overview";
  }
  function navigate(){
    const page=location.hash.replace("#","") || "overview";
    const valid=["overview","transactions","savings","budget","insights","reports","settings"];
    setActivePage(valid.includes(page)?page:"overview");
  }
  function openDialog(transaction=null){
    $("transactionForm").reset(); $("formError").textContent="";
    $("entryId").value=transaction?.id || "";
    $("dialogTitle").textContent=transaction?"Edit transaction":"Add transaction";
    $("entryDate").value=transaction?.date || todayISO();
    document.querySelector(`input[name="entryType"][value="${transaction?.type || "income"}"]`).checked=true;
    populateEntryCategories(transaction?.type || "income",transaction?.category);
    $("entryAmount").value=transaction?.amount ?? "";
    $("entryNote").value=transaction?.note || "";
    $("transactionDialog").showModal();
  }
  function closeDialog(){ $("transactionDialog").close(); }
  function populateEntryCategories(type,selected){
    // Category is free text: keep the user's custom value when switching money type.
    $("entryCategory").value=selected || "";
  }
  function saveTransaction(event){
    event.preventDefault();
    const id=$("entryId").value;
    const type=document.querySelector('input[name="entryType"]:checked').value;
    const date=$("entryDate").value;
    const category=$("entryCategory").value.trim();
    const amount=Number($("entryAmount").value);
    const note=$("entryNote").value.trim();
    if(!validISODate(date)){ $("formError").textContent="Please enter a real calendar date."; return; }
    if(date>todayISO()){ $("formError").textContent="A transaction date cannot be in the future."; return; }
    if(!category){ $("formError").textContent="Please enter a category."; return; }
    if(category.length>40){ $("formError").textContent="Keep the category under 40 characters."; return; }
    if(!Number.isFinite(amount)||amount<=0){ $("formError").textContent=`Enter an amount greater than ${money(0)}.`; return; }
    if(amount>100000000){ $("formError").textContent="Please enter a smaller, realistic amount."; return; }
    const previous= id ? state.transactions.find(t=>t.id===id) : null;
    const record={id:id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random()),createdAt:previous?.createdAt || Date.now(),date,type,category,amount:Math.round(amount*100)/100,note};
    if(id){state.transactions=state.transactions.map(t=>t.id===id?record:t);showToast("Transaction updated.");}
    else {state.transactions.push(record);showToast("Transaction saved.");}
    saveState(); closeDialog(); renderAll();
  }
  function deleteTransaction(id){
    if(!confirm("Delete this transaction? This cannot be undone.")) return;
    state.transactions=state.transactions.filter(t=>t.id!==id);saveState();renderAll();showToast("Transaction deleted.");
  }
  function renderProfile(){
    const name=state.profileName || "MoneyWise User";
    $("profileDisplayName").textContent=name;
    $("profileAvatar").textContent=Array.from(name.trim())[0]?.toUpperCase() || "M";
    $("settingsAvatar").textContent=Array.from(name.trim())[0]?.toUpperCase() || "M";
    $("welcomeHeading").textContent=`Welcome, ${name}!`;
    $("profileNameInput").value=name;
  }
  function renderStats(){
    const t=totals();
    $("totalIncome").textContent=money(t.income);$("totalExpense").textContent=money(t.expense);$("balance").textContent=money(t.balance);
    $("reportCount").textContent=state.transactions.length;$("reportIncome").textContent=money(t.income);$("reportExpense").textContent=money(t.expense);$("reportBalance").textContent=money(t.balance);
  }
  function renderChart(){
    const expenses=state.transactions.filter(t=>t.type==="expense");
    const sums={};expenses.forEach(t=>sums[t.category]=(sums[t.category]||0)+Number(t.amount));
    const entries=Object.entries(sums).sort((a,b)=>b[1]-a[1]);const total=expenses.reduce((s,t)=>s+Number(t.amount),0);
    $("donutTotal").textContent=money(total);
    if(!total){$("categoryDonut").style.background="conic-gradient(#e5eee8 0 100%)";$("categoryLegend").innerHTML='<p class="empty-note">Add expenses to see your chart.</p>';return;}
    let start=0;const segments=entries.map(([name,value],i)=>{const end=start+value/total*100;const part=`${COLORS[i%COLORS.length]} ${start}% ${end}%`;start=end;return part;});
    $("categoryDonut").style.background=`conic-gradient(${segments.join(",")})`;
    $("categoryLegend").innerHTML=entries.map(([name,value],i)=>`<div class="legend-item"><span class="legend-dot" style="background:${COLORS[i%COLORS.length]}"></span><span>${safeText(name)}</span><strong>${Math.round(value/total*100)}%</strong></div>`).join("");
  }
  function renderTransactionItem(t){
    return `<div class="transaction-item"><span class="transaction-symbol ${t.type}">${t.type==="income"?"↗":"↘"}</span><div class="transaction-info"><strong>${safeText(t.note || t.category)}</strong><small>${safeText(t.category)} · ${safeText(t.date)}</small></div><strong class="transaction-amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</strong></div>`;
  }
  function renderRecent(){
    const list=sortedTransactions().slice(0,5);
    $("recentTransactions").innerHTML=list.length?list.map(renderTransactionItem).join():'<p class="empty-note">No transactions yet. Add your first entry.</p>';
  }
  function renderFilters(){
    const select=$("categoryFilter"),old=select.value;
    const categories=[...new Set([...Object.values(CATEGORIES).flat(),...state.transactions.map(t=>t.category).filter(Boolean)])].sort((a,b)=>a.localeCompare(b));
    select.innerHTML='<option value="">All categories</option>'+categories.map(c=>`<option value="${safeText(c)}">${safeText(c)}</option>`).join("");
    select.value=old;
  }
  function renderTable(){
    const q=$("searchInput").value.trim().toLowerCase(),cat=$("categoryFilter").value,from=$("fromDate").value,to=$("toDate").value;
    let rows=sortedTransactions().filter(t=>(!q || `${t.note} ${t.category} ${t.type}`.toLowerCase().includes(q))&&(!cat||t.category===cat)&&(!from||t.date>=from)&&(!to||t.date<=to));
    $("transactionRows").innerHTML=rows.length?rows.map(t=>`<tr><td>${safeText(t.date)}</td><td><strong>${safeText(t.note||"—")}</strong></td><td>${safeText(t.category)}</td><td><span class="type-pill ${t.type}">${t.type==="income"?"Received":"Spent"}</span></td><td class="align-right ${t.type==="income"?"positive":"negative"}"><strong>${t.type==="income"?"+":"−"}${money(t.amount)}</strong></td><td><div class="row-actions"><button class="tiny-btn" data-edit="${safeText(t.id)}">Edit</button><button class="tiny-btn delete" data-delete="${safeText(t.id)}">Delete</button></div></td></tr>`).join(""):'<tr><td colspan="6" class="empty-cell">No matching transactions. Try changing your search or filters.</td></tr>';
    $("transactionCount").textContent=`${rows.length} of ${state.transactions.length} entries`;
  }
  function goalProgress(){
    const goal=state.goal||defaultState().goal,t=totals(),target=Number(goal.target)||0,remaining=Math.max(0,target-Math.max(0,t.balance));
    const percent=target>0?Math.min(100,Math.max(0,t.balance)/target*100):0;
    const days=goal.date&&validISODate(goal.date)?dayDiff(todayISO(),goal.date):null;
    const daily=days!==null&&days>0?remaining/days:null;
    return {goal,target,saved:Math.max(0,t.balance),remaining,percent,days,daily};
  }
  function renderGoal(){
    const g=goalProgress(),p=Math.round(g.percent);
    $("overviewGoalName").textContent=g.goal.name||"My savings goal";$("overviewGoalSaved").textContent=money(g.saved);$("overviewGoalTarget").textContent=`of ${money(g.target)}`;
    $("overviewGoalBar").style.width=p+"%";$("overviewGoalPercent").textContent=p+"% complete";$("overviewGoalDate").textContent=g.goal.date?`By ${g.goal.date}`:"No deadline";
    $("overviewGoalTip").textContent=g.target?(g.remaining===0?"Goal reached! Great work.":g.days===null?"Add a target date to calculate your daily savings pace.":g.days<0?"Your target date has passed. Update it to make a new plan.":g.days===0?`Your goal is due today. You still need ${money(g.remaining)}.`:`Save ${money(g.daily)} a day to reach your goal in ${g.days} days.`):"Set a target and date to create your savings plan.";
    $("goalName").value=g.goal.name||"";$("goalTarget").value=g.target||"";$("goalDate").value=g.goal.date||"";
    $("goalDetailName").textContent=g.goal.name||"My savings goal";$("goalDetailPercent").textContent=p+"%";$("goalDetailBar").style.width=p+"%";
    $("goalDetailSaved").textContent=money(g.saved);$("goalDetailTarget").textContent=`of ${money(g.target)}`;$("goalRemaining").textContent=money(g.remaining);
    $("goalDays").textContent=g.days===null?"—":g.days<0?"Passed":String(g.days);
    $("dailyNeeded").textContent=g.daily===null?(g.remaining===0?"Achieved":"—"):money(g.daily);
    $("goalStatus").textContent=g.remaining===0?"Your current balance meets this goal.":g.days!==null&&g.days<0?"The deadline has passed. Choose a future date to recalculate.":"Savings progress uses your current balance (income minus expenses) as an estimate. It is not a separate bank account.";
    renderMilestones(g);
  }
  function renderMilestones(g){
    const milestones=[{name:`First ${money(500)}`,desc:`Reach ${money(500)} balance`,ok:g.saved>=500,icon:"🌱"},{name:"Quarter way",desc:"Reach 25% of goal",ok:g.percent>=25,icon:"🌿"},{name:"Halfway there",desc:"Reach 50% of goal",ok:g.percent>=50,icon:"⭐"},{name:"Goal achieved",desc:"Reach 100% of goal",ok:g.target>0&&g.percent>=100,icon:"🏆"}];
    $("milestones").innerHTML=milestones.map(m=>`<div class="milestone ${m.ok?"":"locked"}"><div class="medal">${m.icon}</div><strong>${m.name}</strong><small>${m.ok?"Unlocked":m.desc}</small></div>`).join("");
  }
  function monthExpenses(){
    const now=todayISO(),month=now.slice(0,7);
    return state.transactions.filter(t=>t.type==="expense"&&t.date.slice(0,7)===month).reduce((s,t)=>s+Number(t.amount),0);
  }
  function renderBudget(){
    const spent=monthExpenses(),budget=Number(state.budget)||0,left=budget-spent,percent=budget>0?spent/budget*100:0;
    $("budgetAmount").value=budget||"";$("budgetMonth").textContent=new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"});
    $("budgetSpent").textContent=money(spent);$("budgetBar").style.width=Math.min(100,percent)+"%";
    $("budgetUsed").textContent=budget?`${Math.round(percent)}% of budget used`:"No budget set";$("budgetLeft").textContent=budget?(left>=0?`${money(left)} left`:`${money(Math.abs(left))} over`):"—";
    $("budgetMessage").textContent=!budget?"Set a monthly budget to track your spending.":left<0?"You've passed your monthly limit. Review optional spending before making more purchases.":percent>=80?"You're getting close to your monthly limit. Keep an eye on the remaining amount.":"You're within your monthly budget. Keep recording expenses to stay on track.";
  }
  function spendingShare(){
    const expenses=state.transactions.filter(t=>t.type==="expense"),total=expenses.reduce((s,t)=>s+Number(t.amount),0),by={};
    expenses.forEach(t=>by[t.category]=(by[t.category]||0)+Number(t.amount));
    return {total,by};
  }
  function dailyStreak(){
    // Do not claim a streak before the student has started recording anything.
    if(!state.transactions.length) return 0;
    const expenseDates=new Set(state.transactions.filter(t=>t.type==="expense").map(t=>t.date));
    let count=0,d=new Date();d.setHours(0,0,0,0);
    for(let i=0;i<366;i++){
      const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      if(expenseDates.has(key)) break;
      count++;d.setDate(d.getDate()-1);
    }
    return count;
  }
  function renderStreak(){
    const streak=dailyStreak();$("streakNumber").textContent=streak;
    $("streakMessage").textContent=streak?`You've recorded no expenses for ${streak} consecutive day${streak===1?"":"s"}, counting back from today.`:"An expense is recorded today, or you have not started your tracker yet. A fresh no-spend streak can begin tomorrow.";
    const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;const spent=state.transactions.some(t=>t.type==="expense"&&t.date===key);days.push(`<div class="streak-day ${spent?"spent":"good"}">${d.toLocaleDateString("en-IN",{weekday:"short"})}<strong>${d.getDate()}</strong>${spent?"Spent":"No spend"}</div>`);}
    $("streakCalendar").innerHTML=days.join("");
  }
  function coachAdvice(){
    const t=totals(),{total,by}=spendingShare(),items=[];
    if(!state.transactions.length)items.push(["Start with one entry","Add fictional or sample income and expenses to see your dashboard and get useful suggestions."]);
    else {
      if(t.balance<0)items.push(["Your expenses are above your income",`Your recorded expenses exceed income by ${money(Math.abs(t.balance))}. Review your categories and consider a realistic spending plan.`]);
      else items.push(["Your current balance",`You have ${money(t.balance)} remaining based on the entries recorded in this browser.`]);
      const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
      if(top&&total>0){
        const share=Math.round(top[1]/total*100);
        items.push(["Your biggest spending category",`${top[0]} makes up ${share}% of your recorded expenses (${money(top[1])}). Consider setting a small limit for this category next week.`]);
      }
      const food=(by["Food & snacks"]||0);
      if(total>0&&food/total>=.30)items.push(["A practical snack-saving idea",`Food and snacks add up to ${money(food)} (${Math.round(food/total*100)}% of your spending). Try planning a snack allowance before you go out, rather than cutting out every treat.`]);
      const g=goalProgress();
      if(g.target>0&&g.remaining>0&&g.days!==null&&g.days>0){
        items.push(["Your daily savings plan",`You have ${money(g.saved)} towards ${g.goal.name||"your goal"}. You still need ${money(g.remaining)} over ${g.days} days, so aim for about ${money(g.daily)} each day until ${g.goal.date}.`]);
        if(g.daily!==null)items.push(["One next step",`When you receive pocket money, try setting aside ${money(g.daily)} first. Then plan snacks and travel from what remains. This is a suggested pace, not a guarantee.`]);
      }
      const budget=Number(state.budget)||0,spent=monthExpenses();
      if(budget>0)items.push(["Monthly budget check",spent>budget?`You are ${money(spent-budget)} above your monthly limit.`:`You have ${money(budget-spent)} left in this month's budget.`]);
    }
    return items;
  }
  function renderAlerts(){
    const t=totals(),{total,by}=spendingShare(),g=goalProgress(),alerts=[];
    if(g.target>0&&g.remaining===0)alerts.push("You've reached your savings goal. Well done!");
    else if(g.target>0&&g.days!==null&&g.days>0)alerts.push(`Save ${money(g.daily)} a day to reach your goal in ${g.days} days.`);
    else if(g.target>0&&g.days===0)alerts.push("Your savings goal is due today. Check your remaining amount.");
    else if(g.target>0&&g.days<0)alerts.push("Your goal date has passed. Update the deadline to make a new plan.");
    else alerts.push("Set a savings target and date to get a daily savings plan.");
    const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0];
    if(top&&total>0)alerts.push(`${top[0]} are ${Math.round(top[1]/total*100)}% of your spending.`);
    else alerts.push("Add an expense to see which category takes the largest share of your spending.");
    if(t.balance<0)alerts.push("Your recorded expenses are higher than your recorded income.");
    $("dashboardAlerts").innerHTML=alerts.map((a,i)=>`<div class="alert-item"><span class="alert-bullet">${i===0?currencySymbol():"✦"}</span><span>${safeText(a)}</span></div>`).join("");
    $("coachMessages").innerHTML=coachAdvice().map(([title,msg])=>`<div class="coach-message"><strong>${safeText(title)}</strong><p>${safeText(msg)}</p></div>`).join("");
  }
  // Hybrid Money Coach: transparent local analysis first, optional cloud chat second.
  let cloudApiKey = ""; // Deliberately session-only; never written to LocalStorage.
  function assistantSummary(){
    const t=totals(), share=spendingShare(), g=goalProgress(), budget=Number(state.budget)||0;
    const categories=Object.entries(share.by).sort((a,b)=>b[1]-a[1]).map(([category,amount])=>({category,amount:Number(amount.toFixed(2)),sharePercent:share.total?Math.round(amount/share.total*100):0}));
    return {currency:selectedCurrency,transactionCount:state.transactions.length,totalIncome:Number(t.income.toFixed(2)),totalExpenses:Number(t.expense.toFixed(2)),currentBalance:Number(t.balance.toFixed(2)),expenseByCategory:categories,goal:{name:g.goal.name||"Savings goal",target:g.target,saved:g.saved,remaining:g.remaining,deadline:g.goal.date||null,daysRemaining:g.days,dailySavingsNeeded:g.daily===null?null:Number(g.daily.toFixed(2))},monthlyBudget:budget,currentMonthExpenses:Number(monthExpenses().toFixed(2)),budgetRemaining:budget?Number((budget-monthExpenses()).toFixed(2)):null};
  }
  function localCoachAnswer(question){
    const q=question.toLowerCase(),d=assistantSummary(),top=d.expenseByCategory[0];
    const fmt=money;
    if(!d.transactionCount)return "There are no transactions recorded yet. Add pocket money and a few expenses, or load Kabir's fictional sample data from Settings, and I can analyse them.";
    if(/where|spend|spending|category|biggest|most/.test(q)){
      if(!top)return "You have not recorded any expenses yet. Add an expense to see your spending categories.";
      return `Your largest recorded spending category is ${top.category}: ${fmt(top.amount)}, about ${top.sharePercent}% of all recorded expenses. Total recorded spending is ${fmt(d.totalExpenses)}. A practical next step is to set a small, realistic limit for ${top.category} for the coming week and review it later.`;
    }
    if(/daily|each day|per day|save|saving|savings|goal|target|headphone/.test(q)){
      const g=d.goal;
      if(!g.target)return "You haven't set a savings goal yet. Open Savings, enter what you are saving for, the target amount and a deadline.";
      if(g.remaining<=0)return `Your current recorded balance of ${fmt(d.currentBalance)} meets your ${g.name} target of ${fmt(g.target)}. Keep recording transactions so the estimate stays up to date.`;
      if(g.daysRemaining===null)return `You still need ${fmt(g.remaining)} for ${g.name}. Add a deadline in Savings and I can calculate a daily target.`;
      if(g.daysRemaining<0)return `The deadline for ${g.name} has passed. You still need ${fmt(g.remaining)}. Choose a new realistic date to calculate a fresh plan.`;
      if(g.daysRemaining===0)return `Your ${g.name} goal is due today and ${fmt(g.remaining)} is still needed. The target has not been met based on the current recorded balance; consider changing the deadline rather than forcing an unrealistic plan.`;
      return `For ${g.name}, your target is ${fmt(g.target)} and your current balance-based savings estimate is ${fmt(g.saved)}. You still need ${fmt(g.remaining)} over ${g.daysRemaining} days. That is about ${fmt(g.dailySavingsNeeded)} per day, or ${fmt(g.dailySavingsNeeded*7)} per week. This is a planning estimate, not money already set aside in a separate account.`;
    }
    if(/budget|limit|month/.test(q)){
      if(!d.monthlyBudget)return "You haven't set a monthly budget yet. Open Budget and enter a limit to track this month's spending.";
      return d.budgetRemaining>=0?`This month's recorded expenses are ${fmt(d.currentMonthExpenses)} against your ${fmt(d.monthlyBudget)} budget, leaving ${fmt(d.budgetRemaining)}. Keep checking the total as you add expenses.`:`This month's recorded expenses are ${fmt(d.currentMonthExpenses)}, which is ${fmt(Math.abs(d.budgetRemaining))} above your ${fmt(d.monthlyBudget)} budget. Review upcoming optional spending and adjust the budget if the original limit was unrealistic.`;
    }
    if(/balance|left|available|afford/.test(q)){
      const g=d.goal;
      return `Your recorded income is ${fmt(d.totalIncome)} and recorded expenses are ${fmt(d.totalExpenses)}, giving a balance of ${fmt(d.currentBalance)}. ${d.currentBalance<0?"Your recorded expenses are higher than income, so review the entries and your upcoming plans.":`Your balance is positive. Your ${g.name} goal still needs ${fmt(g.remaining)} based on the current balance estimate.`} Remember, this balance is calculated from entries in MoneyWise; it is not a live bank balance.`;
    }
    if(/predict|forecast|end of month|estimate/.test(q)){
      const expenses=state.transactions.filter(x=>x.type==="expense");
      if(expenses.length<3)return "I need at least three recorded expenses to make a simple spending estimate. Even then, it is only a rough projection based on the entries available, not a guarantee.";
      const dates=expenses.map(x=>x.date).sort(),first=parseDate(dates[0]),last=parseDate(todayISO());
      const elapsed=Math.max(1,Math.floor((last-first)/86400000)+1),daily=d.totalExpenses/elapsed;
      const daysLeft=new Date(last.getFullYear(),last.getMonth()+1,0).getDate()-last.getDate();
      return `Across ${elapsed} calendar days since your first recorded expense, your average recorded spending is about ${fmt(daily)} per day. If that pace continued for ${daysLeft} more days, the simple month-end estimate would be about ${fmt(d.currentMonthExpenses+daily*daysLeft)} for this month. This rough estimate assumes the same pace and may be inaccurate if your spending changes.`;
    }
    return `Here is a quick snapshot: income ${fmt(d.totalIncome)}, expenses ${fmt(d.totalExpenses)}, balance ${fmt(d.currentBalance)}. Your goal is ${d.goal.name} (${fmt(d.goal.saved)} saved by the balance estimate out of ${fmt(d.goal.target)}). Try asking “Where is most of my spending going?”, “How much should I save each day?” or “How much budget is left?”`;
  }
  function addAssistantMessage(text,who){
    const chat=$("assistantChat"),bubble=document.createElement("div");bubble.className=`assistant-bubble ${who==="user"?"assistant-user":"assistant-bot"}`;
    const label=document.createElement("strong");label.textContent=who==="user"?"You":"Money Coach";
    const p=document.createElement("p");p.textContent=text;bubble.append(label,p);chat.appendChild(bubble);chat.scrollTop=chat.scrollHeight;return bubble;
  }
  async function cloudCoachAnswer(question){
    const base=$("aiBaseUrl").value.trim().replace(/\/+$/, ""),model=$("aiModel").value.trim();
    if(!base||!model||!cloudApiKey)throw new Error("Add a base URL, model name and session API key in Cloud AI settings.");
    const parsed=new URL(base);
    if(parsed.protocol!=="https:" && !(parsed.protocol==="http:"&&["localhost","127.0.0.1"].includes(parsed.hostname)))throw new Error("Use HTTPS for a remote AI endpoint. HTTP is allowed only for localhost.");
    const summary=assistantSummary();
    const response=await fetch(`${base}/chat/completions`,{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${cloudApiKey}`},body:JSON.stringify({model,temperature:0.3,messages:[{role:"system",content:"You are MoneyWise, an educational money coach for students. Use only the supplied compact summary. Never invent transactions or claim to access bank accounts. Give practical, non-judgmental budgeting and saving education; do not pressure the student to skip essentials or ask for sensitive personal data. Explain estimates and uncertainty. Do not claim to be a financial adviser. Keep replies concise and use the selected currency."},{role:"user",content:`Student question: ${question}\n\nCompact MoneyWise summary (currency ${selectedCurrency}): ${JSON.stringify(summary)}`} ]})});
    if(!response.ok)throw new Error(`Cloud service returned HTTP ${response.status}.`);
    const data=await response.json(),answer=data?.choices?.[0]?.message?.content;
    if(typeof answer!=="string"||!answer.trim())throw new Error("The cloud service returned an empty reply.");
    return answer.trim();
  }
  async function askMoneyCoach(question){
    const q=question.trim();if(!q)return;
    addAssistantMessage(q,"user");$("assistantQuestion").value="";
    const cloud=$("aiCloudEnabled").checked;
    const pending=addAssistantMessage(cloud?"Checking the optional AI service…":"Looking at your saved MoneyWise records…","bot");pending.classList.add("assistant-thinking");
    let answer;
    if(cloud){try{answer=await cloudCoachAnswer(q);$("assistantModeBadge").textContent="● Cloud AI · connected for this session";}
      catch(error){answer=`Cloud AI could not be reached (${error.message}). I'll answer offline instead.\n\n${localCoachAnswer(q)}`;$("assistantModeBadge").textContent="● Offline fallback · ready";}}
    else {answer=localCoachAnswer(q);$("assistantModeBadge").textContent="● Offline mode · ready";}
    pending.classList.remove("assistant-thinking");pending.querySelector("p").textContent=answer;
  }
  function initAssistant(){
    $("assistantForm").addEventListener("submit",e=>{e.preventDefault();askMoneyCoach($("assistantQuestion").value);});
    document.querySelectorAll("[data-prompt]").forEach(btn=>btn.addEventListener("click",()=>askMoneyCoach(btn.dataset.prompt)));
    $("assistantSettingsToggle").addEventListener("click",()=>{$("assistantSettings").hidden=!$("assistantSettings").hidden;});
    $("aiApiKey").addEventListener("input",e=>{cloudApiKey=e.target.value;});
    $("aiCloudEnabled").addEventListener("change",()=>{$("assistantModeBadge").textContent=$("aiCloudEnabled").checked?"● Cloud AI selected · configure to connect":"● Offline mode · ready";$("assistantPrivacyNote").textContent=$("aiCloudEnabled").checked?"When cloud AI is used, only a compact financial summary and your question are sent to the configured provider.":"Offline mode keeps your financial data on this device.";});
  }

  function applyTheme(mode){
    const dark = mode === "dark";
    document.body.classList.toggle("dark-mode", dark);
    const button = $("darkModeToggle");
    if(button){
      button.textContent = dark ? "Switch to light Aero mode" : "Enable dark mode";
      button.setAttribute("aria-pressed", String(dark));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute("content", dark ? "#071a35" : "#176da8");
  }
  function toggleTheme(){
    const next = document.body.classList.contains("dark-mode") ? "light" : "dark";
    try{localStorage.setItem(THEME_KEY,next);}catch(error){showToast("Theme could not be saved in this browser.");}
    applyTheme(next);
  }
  function renderAll(){
    renderProfile();renderStats();renderChart();renderRecent();renderFilters();renderTable();renderGoal();renderBudget();renderStreak();renderAlerts();
  }
  function exportCSV(){
    if(!state.transactions.length){showToast("There are no transactions to export yet.");return;}
    const rows=[["Date","Type","Category",`Amount (${selectedCurrency})`,"Note"],...sortedTransactions().map(t=>[t.date,t.type,t.category,Number(t.amount).toFixed(2),t.note||""])];
    const csv=rows.map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="moneywise-transactions.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);showToast("CSV report downloaded.");
  }
  function loadDemo(){
    if(state.transactions.length&&!confirm("Replace your current transactions, goal and budget with fictional demo data?"))return;
    const today=parseDate(todayISO()),fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const ago=n=>{const d=new Date(today);d.setDate(d.getDate()-n);return fmt(d);};
    state.transactions=[
      {id:"demo-1",date:ago(18),type:"income",category:"Pocket money",amount:1500,note:"Monthly pocket money"},
      {id:"demo-2",date:ago(16),type:"expense",category:"Food & snacks",amount:120,note:"Snacks"},
      {id:"demo-3",date:ago(14),type:"expense",category:"Travel",amount:180,note:"Bus fare"},
      {id:"demo-4",date:ago(12),type:"expense",category:"Books & stationery",amount:250,note:"Notebooks"},
      {id:"demo-5",date:ago(9),type:"income",category:"Gift",amount:500,note:"Birthday gift"},
      {id:"demo-6",date:ago(7),type:"expense",category:"Food & snacks",amount:160,note:"Lunch"},
      {id:"demo-7",date:ago(4),type:"expense",category:"Entertainment",amount:100,note:"Movie ticket"},
      {id:"demo-8",date:ago(2),type:"expense",category:"Food & snacks",amount:90,note:"Juice and snack"}
    ];
    // IAIB demonstration scenario: Kabir is saving ₹2,000 for headphones by 31 January 2027.
    state.goal={name:"Headphones",target:2000,date:"2027-01-31"};
    state.profileName="Kabir";
    state.budget=1000;
    saveState();renderAll();showToast("Kabir's fictional sample data loaded.");
  }
  function clearAll(){
    if(!confirm("Permanently clear all MoneyWise transactions, goal and budget from this browser?"))return;
    state=defaultState();saveState();renderAll();showToast("MoneyWise local data cleared.");
  }

  $("darkModeToggle").addEventListener("click",toggleTheme);
  $("currencySelect").addEventListener("change",e=>setCurrency(e.target.value));
  $("profileChip").addEventListener("click",()=>{location.hash="#settings";});
  $("profileForm").addEventListener("submit",e=>{
    e.preventDefault();
    const name=$("profileNameInput").value.trim();
    if(!name){showToast("Please enter a display name.");return;}
    state.profileName=name.slice(0,28);saveState();renderProfile();showToast("Your profile name has been updated.");
  });
  $("transactionForm").addEventListener("submit",saveTransaction);
  $("quickAddBtn").addEventListener("click",()=>openDialog());
  $("addFromTransactions").addEventListener("click",()=>openDialog());
  $("closeDialog").addEventListener("click",closeDialog);
  $("cancelDialog").addEventListener("click",closeDialog);
  $("transactionDialog").addEventListener("click",e=>{if(e.target===$("transactionDialog"))closeDialog();});
  $("transactionRows").addEventListener("click",e=>{
    const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
    if(edit){const t=state.transactions.find(x=>x.id===edit.dataset.edit);if(t)openDialog(t);}
    if(del)deleteTransaction(del.dataset.delete);
  });
  ["searchInput","categoryFilter","fromDate","toDate"].forEach(id=>$(id).addEventListener("input",renderTable));
  $("clearFilters").addEventListener("click",()=>{$("searchInput").value="";$("categoryFilter").value="";$("fromDate").value="";$("toDate").value="";renderTable();});
  $("goalForm").addEventListener("submit",e=>{
    e.preventDefault();const name=$("goalName").value.trim(),target=Number($("goalTarget").value),date=$("goalDate").value;
    if(!name||!Number.isFinite(target)||target<=0||!validISODate(date)){showToast("Enter a goal name, positive target and valid date.");return;}
    if(date<todayISO()){showToast("Choose today or a future date for your goal.");return;}
    state.goal={name,target:Math.round(target*100)/100,date};saveState();renderAll();showToast("Savings goal saved.");
  });
  $("budgetForm").addEventListener("submit",e=>{
    e.preventDefault();const amount=Number($("budgetAmount").value);
    if(!Number.isFinite(amount)||amount<=0){showToast(`Enter a monthly budget greater than ${money(0)}.`);return;}
    state.budget=Math.round(amount*100)/100;saveState();renderAll();showToast("Monthly budget saved.");
  });
  $("exportCsv").addEventListener("click",exportCSV);
  $("loadDemo").addEventListener("click",loadDemo);
  $("clearData").addEventListener("click",clearAll);
  // First-time tutorial and its controls.
  const tutorialSteps = [
    {icon:"👋",title:"Welcome to MoneyWise!",text:"MoneyWise helps you keep track of the money you receive and spend.",items:["Use the sidebar to move between sections.","Your records are saved in this browser on this device."]},
    {icon:"＋",title:"Add a transaction",text:"Select Add transaction, choose money received or money spent, then enter the date, category and amount.",items:["You can type any category you like.","Add an optional note to remember what the transaction was for."]},
    {icon:currencySymbol(),title:"Understand your balance",text:"Your balance is your total recorded income minus your total recorded expenses.",items:["A negative balance means recorded expenses are higher than recorded income.","The savings goal uses your current non-negative balance as an estimate."]},
    {icon:"🎯",title:"Set a budget and savings goal",text:"Use the Savings and Budget sections to set targets and review your progress.",items:["Offline Money Coach analyses your saved records.","Ask Money Coach questions about spending, budget and savings."]},
    {icon:"📄",title:"Review and export",text:"Visit Transactions to search or filter your history, and Reports to export a CSV file.",items:["Your data stays in this browser; it is not automatically synced to other devices.","You can reopen this guide anytime with the How to use button."]}
  ];
  let tutorialIndex = 0;
  function renderTutorialStep(){
    const step=tutorialSteps[tutorialIndex];
    $("tutorialStepLabel").textContent=`Step ${tutorialIndex+1} of ${tutorialSteps.length}`;
    $("tutorialProgressBar").style.width=`${((tutorialIndex+1)/tutorialSteps.length)*100}%`;
    $("tutorialIcon").textContent=step.icon;
    $("tutorialStepTitle").textContent=step.title;
    $("tutorialStepText").textContent=step.text;
    $("tutorialStepList").innerHTML=step.items.map(item=>`<li>${safeText(item)}</li>`).join("");
    $("tutorialBack").disabled=tutorialIndex===0;
    $("tutorialNext").textContent=tutorialIndex===tutorialSteps.length-1?"Finish":"Next";
  }
  function openTutorial(){tutorialIndex=0;renderTutorialStep();if(!$("tutorialDialog").open) $("tutorialDialog").showModal();}
  function closeTutorial(){if($("tutorialDialog").open) $("tutorialDialog").close();try{localStorage.setItem("moneywise_tutorial_seen_v1","yes");}catch(error){}}
  $("tutorialBtn").addEventListener("click",openTutorial);
  $("tutorialClose").addEventListener("click",closeTutorial);
  $("tutorialSkip").addEventListener("click",closeTutorial);
  $("tutorialBack").addEventListener("click",()=>{if(tutorialIndex>0){tutorialIndex--;renderTutorialStep();}});
  $("tutorialNext").addEventListener("click",()=>{if(tutorialIndex<tutorialSteps.length-1){tutorialIndex++;renderTutorialStep();}else closeTutorial();});
  $("tutorialDialog").addEventListener("click",e=>{if(e.target===$("tutorialDialog"))closeTutorial();});
  try{if(localStorage.getItem("moneywise_tutorial_seen_v1")!=="yes")openTutorial();}catch(error){}
  initAssistant();
  window.addEventListener("hashchange",navigate);
  $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase();
  $("dateChip").textContent=new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
  $("entryDate").max=todayISO();
  applyTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light");
  applyCurrency();navigate();
})();