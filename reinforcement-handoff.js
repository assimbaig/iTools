function openReinforcementBoq(payload) {
  sessionStorage.setItem('itools.reinforcement.pending',JSON.stringify(payload));
  location.href='/boq.html#reinforcement';
}
