const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_VALUES = new Map(
  [...BASE58_ALPHABET].map((character, index) => [character, BigInt(index)]),
);

/**
 * Validates the Base58 encoding and 32-byte length of a Solana public key.
 * This checks address format only; it does not confirm that an account exists
 * or that the account is a token mint.
 */
export function isValidSolanaAddress(address: string): boolean {
  if (address.length < 32 || address.length > 44) {
    return false;
  }

  let decodedValue = 0n;

  for (const character of address) {
    const digit = BASE58_VALUES.get(character);
    if (digit === undefined) {
      return false;
    }

    decodedValue = decodedValue * 58n + digit;
  }

  const leadingZeroBytes = address.match(/^1*/)?.[0].length ?? 0;
  const hexLength = decodedValue === 0n ? 0 : decodedValue.toString(16).length;
  const decodedBytes = Math.ceil(hexLength / 2);

  return leadingZeroBytes + decodedBytes === 32;
}
