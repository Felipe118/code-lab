export type Instruction =
  | { op: 'LOAD'; rd: number; addr: number }
  | { op: 'STORE'; ra: number; addr: number }
  | { op: 'ADD'; rd: number; ra: number; rb: number }
  | { op: 'ADDI'; rd: number; ra: number; imm: number }
  | { op: 'JNZ'; ra: number; target: number }
  | { op: 'HALT' }

export type Phase = 'start' | 'fetch' | 'decode' | 'execute' | 'writeback' | 'halt'

export const REGISTER_COUNT = 4

export interface CpuStep {
  phase: Phase
  /** Contador de programa depois deste passo. */
  pc: number
  /** Registrador de instrução (texto da instrução em andamento). */
  ir: string | null
  registers: number[]
  memory: number[]
  /** Pulsos de clock gastos (neste modelo, cada fase custa 1). */
  cycles: number
  /** Instruções concluídas. */
  instructions: number
  /** O que mudou neste passo, para destaque visual. */
  changed: { register: number | null; memory: number | null }
  message: string
  done: boolean
}

export interface Program {
  code: Instruction[]
  memory: number[]
}

export function formatInstruction(i: Instruction): string {
  switch (i.op) {
    case 'LOAD':
      return `LOAD R${i.rd}, [${i.addr}]`
    case 'STORE':
      return `STORE R${i.ra}, [${i.addr}]`
    case 'ADD':
      return `ADD R${i.rd}, R${i.ra}, R${i.rb}`
    case 'ADDI':
      return `ADDI R${i.rd}, R${i.ra}, ${i.imm}`
    case 'JNZ':
      return `JNZ R${i.ra}, ${i.target}`
    case 'HALT':
      return 'HALT'
  }
}

/** c = a + b, com a, b e c na memória (endereços 0, 1 e 2). */
export function sumProgram(a: number, b: number): Program {
  return {
    code: [
      { op: 'LOAD', rd: 0, addr: 0 },
      { op: 'LOAD', rd: 1, addr: 1 },
      { op: 'ADD', rd: 2, ra: 0, rb: 1 },
      { op: 'STORE', ra: 2, addr: 2 },
      { op: 'HALT' },
    ],
    memory: [a, b, 0],
  }
}

/** Soma 1 + 2 + ... + n usando um laço (o salto condicional reescreve o PC). Resultado no endereço 2. */
export function loopProgram(n: number): Program {
  return {
    code: [
      { op: 'LOAD', rd: 0, addr: 0 },
      { op: 'LOAD', rd: 1, addr: 1 },
      { op: 'ADD', rd: 1, ra: 1, rb: 0 },
      { op: 'ADDI', rd: 0, ra: 0, imm: -1 },
      { op: 'JNZ', ra: 0, target: 2 },
      { op: 'STORE', ra: 1, addr: 2 },
      { op: 'HALT' },
    ],
    memory: [n, 0, 0],
  }
}

const OPERATION_NAMES: Record<Instruction['op'], string> = {
  LOAD: 'carregar da memória para um registrador',
  STORE: 'gravar um registrador na memória',
  ADD: 'somar dois registradores',
  ADDI: 'somar um valor constante a um registrador',
  JNZ: 'saltar se o registrador for diferente de zero',
  HALT: 'parar a CPU',
}

/**
 * Executa o programa fase a fase (fetch, decode, execute, write back), gerando um passo por fase.
 * O limite de instruções evita laços infinitos.
 */
export function cpuSteps(program: Program, maxInstructions = 200): CpuStep[] {
  const registers = new Array<number>(REGISTER_COUNT).fill(0)
  const memory = [...program.memory]
  let pc = 0
  let cycles = 0
  let instructions = 0
  const steps: CpuStep[] = []

  const push = (
    phase: Phase,
    ir: string | null,
    message: string,
    changed: { register?: number; memory?: number } = {},
    done = false,
  ): void => {
    steps.push({
      phase,
      pc,
      ir,
      registers: [...registers],
      memory: [...memory],
      cycles,
      instructions,
      changed: { register: changed.register ?? null, memory: changed.memory ?? null },
      message,
      done,
    })
  }

  push('start', null, 'A CPU está pronta: PC = 0 e os registradores zerados. A memória guarda os dados de entrada.')

  while (instructions < maxInstructions) {
    const instruction = program.code[pc]
    if (instruction === undefined) {
      push('halt', null, `O PC (${pc}) aponta para fora do programa: a execução termina.`, {}, true)
      return steps
    }
    const text = formatInstruction(instruction)

    // Fetch
    const fetchedFrom = pc
    pc += 1
    cycles += 1
    push('fetch', text, `Fetch: a CPU lê a instrução do endereço ${fetchedFrom} e avança o PC para ${pc}.`)

    // Decode
    cycles += 1
    push('decode', text, `Decode: a unidade de controle identifica a operação ${instruction.op} (${OPERATION_NAMES[instruction.op]}).`)

    // Execute (e valor a gravar)
    cycles += 1
    let writeRegister: number | null = null
    let writeMemory: number | null = null
    let value = 0
    let executeMessage: string

    switch (instruction.op) {
      case 'LOAD':
        value = memory[instruction.addr] ?? 0
        writeRegister = instruction.rd
        executeMessage = `Execute: lê o endereço ${instruction.addr} da memória e obtém ${value}.`
        break
      case 'ADD':
        value = registers[instruction.ra] + registers[instruction.rb]
        writeRegister = instruction.rd
        executeMessage = `Execute: a ULA soma R${instruction.ra} (${registers[instruction.ra]}) e R${instruction.rb} (${registers[instruction.rb]}) e obtém ${value}.`
        break
      case 'ADDI':
        value = registers[instruction.ra] + instruction.imm
        writeRegister = instruction.rd
        executeMessage = `Execute: a ULA soma R${instruction.ra} (${registers[instruction.ra]}) e ${instruction.imm} e obtém ${value}.`
        break
      case 'STORE':
        value = registers[instruction.ra]
        writeMemory = instruction.addr
        executeMessage = `Execute: prepara a escrita de R${instruction.ra} (${value}) no endereço ${instruction.addr}.`
        break
      case 'JNZ':
        if (registers[instruction.ra] !== 0) {
          pc = instruction.target
          executeMessage = `Execute: R${instruction.ra} vale ${registers[instruction.ra]} (diferente de 0), então o salto é tomado e o PC passa a ser ${pc}.`
        } else {
          executeMessage = `Execute: R${instruction.ra} vale 0, então o salto não é tomado e o PC continua em ${pc}.`
        }
        break
      case 'HALT':
        executeMessage = 'Execute: a CPU recebe a ordem de parar.'
        break
    }
    push('execute', text, executeMessage)

    if (instruction.op === 'HALT') {
      instructions += 1
      push('halt', text, 'HALT concluído: o programa terminou.', {}, true)
      return steps
    }

    // Write back
    cycles += 1
    instructions += 1
    if (writeRegister !== null) {
      registers[writeRegister] = value
      push('writeback', text, `Write back: grava ${value} em R${writeRegister}.`, { register: writeRegister })
    } else if (writeMemory !== null) {
      memory[writeMemory] = value
      push('writeback', text, `Write back: grava ${value} no endereço ${writeMemory} da memória.`, { memory: writeMemory })
    } else {
      push('writeback', text, 'Write back: não há resultado a gravar (o efeito do salto já foi aplicado ao PC).')
    }
  }

  push('halt', null, `Limite de ${maxInstructions} instruções atingido: a simulação foi interrompida.`, {}, true)
  return steps
}
