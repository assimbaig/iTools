function evaluateExpression(expression, degrees = true) {
  const text = expression.toLowerCase().replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi').replace(/\s/g,'');
  const tokens = text.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[+*/^%()-]/g) || [];
  if (!tokens.length || tokens.length > 180 || tokens.join('')!==text) fail('Enter a valid expression.');
  const angle = value=>degrees?value*Math.PI/180:value;
  const functions = {sin:value=>Math.sin(angle(value)),cos:value=>Math.cos(angle(value)),tan:value=>{
    if (Math.abs(Math.cos(angle(value)))<1e-14) fail('Tangent is undefined at this angle.');
    return Math.tan(angle(value));
  },sqrt:value=>Math.sqrt(nonnegative(value)),ln:value=>Math.log(positive(value)),log:value=>Math.log10(positive(value)),abs:Math.abs};
  let position = 0;
  function take(token) {
    if (tokens[position] !== token) return false;
    position++;
    return true;
  }
  function primary() {
    if (take('(')) {
      const value = additive();
      if (!take(')')) fail('Close every parenthesis.');
      return value;
    }
    const token = tokens[position++];
    if (token==='pi') return Math.PI;
    if (token==='e') return Math.E;
    if (Object.hasOwn(functions,token)) {
      if (!take('(')) fail('Use parentheses around the function input.');
      const value = additive();
      if (!take(')')) fail('Close every parenthesis.');
      return functions[token](value);
    }
    if (token===undefined || !/^[\d.]/.test(token)) fail('Enter a number or function.');
    return Number(token);
  }
  function power() {
    let value = primary();
    while (take('%')) value /= 100;
    if (take('^')) value **= unary();
    return value;
  }
  function unary() {
    if (take('+')) return unary();
    if (take('-')) return -unary();
    return power();
  }
  function multiply() {
    let value = unary();
    while (true) {
      if (take('*')) value *= unary();
      else if (take('/')) value = divide(value,unary());
      else return value;
    }
  }
  function additive() {
    let value = multiply();
    while (true) {
      if (take('+')) value += multiply();
      else if (take('-')) value -= multiply();
      else return value;
    }
  }
  const value = additive();
  if (position!==tokens.length) fail('Use an operator between terms.');
  if (!Number.isFinite(value)) fail('The result is outside the supported numeric range.');
  return value;
}

for (const [name,slug,scientific] of [
  ['Standard calculator','standard-calculator',false],
  ['Scientific calculator','scientific-calculator',true]
]) {
  catalog.push({
    name,slug,category:'Everyday math',subcategory:'Keypad calculators',scientific,
    fields:[['Expression','text']],calculate:evaluateExpression,
    help: scientific?'Switch between degrees and radians for trigonometry. Use × between adjacent terms.':'Use the keypad or type an expression. The % key converts a number to a fraction.'
  });
}
