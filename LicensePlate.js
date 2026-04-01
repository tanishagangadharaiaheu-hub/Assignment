function getNthPlate(n) {
    const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
     //n is 0 based index
    let letterCount = 0;
    let groupSize = Math.pow(10, 6);

    while (n >= groupSize) {
      n -= groupSize;
      letterCount++;
      groupSize = Math.pow(10, 6 - letterCount) * Math.pow(26, letterCount);
    }
  
    const digitCount = 6 - letterCount;
    const digitBlockSize = Math.pow(10, digitCount);
  
    const letterIndex = Math.floor(n / digitBlockSize);
    const digitIndex = n % digitBlockSize;
  
    let letters = '';
    let temp = letterIndex;
    for (let i = 0; i < letterCount; i++) {
      letters = LETTERS[temp % 26] + letters;
      temp = Math.floor(temp / 26);
    }
  
    const digits = String(digitIndex).padStart(digitCount, '0');
  
    return digits + letters;
  }
  
console.log(getNthPlate(3600000));  
