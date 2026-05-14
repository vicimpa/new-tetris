export function keyCode(code: string | string[]): string {
  if (Array.isArray(code))
    return code.map(keyCode).join(' / ');

  return code.replace(/^(Arrow|Key)/, '');
}
