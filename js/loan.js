/* The loan rules from the PDM Tracking System (loans/workflow.py), ported so
   that visitors can try to break them. */

export const PEOPLE = [
  { id: "peter", name: "Peter", role: "group", title: "Group executive" },
  { id: "ruth", name: "Ruth", role: "sacco", title: "SACCO official" },
  { id: "josephine", name: "Josephine", role: "sacco", title: "SACCO Board chair" },
  { id: "esther", name: "Esther", role: "auditor", title: "Auditor" },
];
const ROLE = { group: "enterprise group executive", sacco: "PDM SACCO official" };

export const STAGES = ["Draft", "Submitted", "Appraised", "Approved", "Paid out"];
export const MOVES = [
  { id: "submit", label: "Submit", from: "Draft", to: "Submitted", role: "group" },
  { id: "appraise", label: "Appraise", from: "Submitted", to: "Appraised", role: "sacco" },
  { id: "approve", label: "Approve", from: "Appraised", to: "Approved", role: "sacco" },
  { id: "pay", label: "Pay out", from: "Approved", to: "Paid out", role: "sacco" },
];

export const newLoan = () => ({ status: "Draft", appraisedBy: null, log: [] });

/** Try a move. Returns {ok, message}; the loan changes only when ok. */
export function move(loan, moveId, person) {
  const m = MOVES.find((x) => x.id === moveId);
  let refusal = "";
  if (loan.status !== m.from) refusal = `A loan cannot go from ${loan.status} to ${m.to}.`;
  else if (m.id === "approve" && loan.appraisedBy === person.id) refusal = "The official who appraised this loan cannot also decide it. Another SACCO official must decide.";
  else if (person.role !== m.role) refusal = `Only the ${ROLE[m.role]} can make this change.`;
  const ok = !refusal;
  const message = ok ? `${loan.status} → ${m.to}` : refusal;
  if (ok) {
    loan.status = m.to;
    if (m.id === "appraise") loan.appraisedBy = person.id;
  }
  loan.log.unshift({ who: person.name, action: m.label, ok, message });
  return { ok, message };
}
