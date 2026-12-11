(() => {
  const form = document.querySelector('#estimate-form');
  const tool = typeof catalog !== 'undefined' && catalog.find(item => item.slug === form.dataset.tool);
  const fields = [...form.querySelectorAll('input')];
  if (!tool || fields.length !== tool.fields.length) return;

  const output = document.querySelector('#estimate-value');
  const empty = document.querySelector('#estimate-empty');
  const feedback = document.querySelector('#estimate-feedback');
  const copy = document.querySelector('#estimate-copy');
  const send = document.querySelector('#estimate-send');

  function clear() {
    empty.hidden = false;
    output.hidden = true;
    output.value = '';
    copy.hidden = true;
    send.hidden = true;
    send.removeAttribute('href');
    feedback.textContent = '';
  }

  function calculate() {
    clear();
    try {
      const values = fields.map(field => field.valueAsNumber);
      output.value = tool.calculate(...values);
      output.hidden = false;
      empty.hidden = true;
      copy.hidden = false;
      const href = boqHandoff.href(tool.slug,values);
      if (href) {
        send.href = href;
        send.hidden = false;
      } else {
        feedback.textContent = 'Enter a positive quantity to send a line to the BOQ.';
      }
    } catch (error) {
      feedback.textContent = error.message;
    }
  }

  form.addEventListener('input', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  document.querySelector('#estimate-example').addEventListener('click', event => {
    event.currentTarget.dataset.values.split(',').forEach((value, i) => fields[i].value = value);
    if (form.reportValidity()) calculate();
  });
  copy.addEventListener('click', async () => {
    const value = output.value;
    try {
      await navigator.clipboard.writeText(value);
      if (output.value === value && !output.hidden) feedback.textContent = 'Copied.';
    } catch {
      if (output.value === value && !output.hidden) feedback.textContent = 'Select the result to copy it.';
    }
  });
  form.querySelector('fieldset').disabled = false;
})();
