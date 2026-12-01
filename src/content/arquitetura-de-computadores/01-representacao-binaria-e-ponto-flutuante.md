---
title: Representação binária e ponto flutuante
order: 1
level: fundamental
summary: "Como o computador guarda inteiros, negativos e decimais em bits, e por que 0.1 + 0.2 não dá exatamente 0.3."
tags: [bits, complemento de dois, IEEE 754, ponto flutuante]
---
## O que é a representação binária
Representação binária é a forma como o computador guarda qualquer informação: como uma sequência de **bits**. Um bit (do inglês *binary digit*) é um dígito que vale 0 ou 1, e corresponde a um circuito com dois estados elétricos. Um grupo de 8 bits é um **byte**. Números, textos, imagens e programas são, no fundo, bytes com uma convenção combinada sobre como interpretá-los.

Essa convenção importa porque os mesmos bits podem significar coisas diferentes: `11111011` pode ser o número 251 ou o número -5, dependendo da regra usada. Para números com parte decimal, o padrão mundial é o **IEEE 754**, publicado em 1985 pelo Instituto de Engenheiros Elétricos e Eletrônicos, e adotado por praticamente todas as CPUs e linguagens.

**Antes de ler:** basta saber contar e fazer potências de 2 simples (2, 4, 8, 16...). O resto é explicado aqui.
## O problema: só existem 0 e 1
O circuito do computador só distingue dois estados. Então é preciso decidir como escrever 5, -5, 3,14 ou 0,1 usando apenas esses dois símbolos, e com um número **fixo** de bits, porque a memória é finita. Dois problemas aparecem: quais valores cabem no espaço escolhido e como representar o sinal e a vírgula.
## Modelo mental
Na base 10, cada posição vale uma potência de 10 (unidades, dezenas, centenas). Na base 2, cada posição vale uma potência de 2. O número `1011` em binário é `1·8 + 0·4 + 1·2 + 1·1 = 11`.

```mermaid
flowchart LR
  A["Bits: 1 0 1 1"] --> B["Pesos: 8 4 2 1"]
  B --> C["Soma dos pesos com bit 1: 8 + 2 + 1"]
  C --> D["Valor: 11"]
```
## Como funciona
### Inteiros sem sinal
Com `n` bits é possível formar `2^n` combinações. Com 8 bits são 256 valores, de 0 a 255. O maior valor, `11111111`, é 255. Notação hexadecimal (base 16) é um atalho: cada dígito hexadecimal representa exatamente 4 bits, então `0xFF` é `1111 1111`, ou seja, 255.
### Inteiros com sinal: complemento de dois
Para negativos, quase todo hardware usa o **complemento de dois**. A regra: o bit mais à esquerda passa a valer `-2^(n-1)` em vez de `+2^(n-1)`. Em 8 bits, esse bit vale -128. Assim `11111011` é `-128 + 64 + 32 + 16 + 8 + 2 + 1 = -5`.

Para obter o negativo de um número, inverta todos os bits e some 1. Para 5 (`00000101`): invertendo fica `11111010`, somando 1 fica `11111011`, que é -5. A vantagem é que a **soma comum de bits funciona igual para positivos e negativos**, então o hardware não precisa de um circuito de subtração separado. Em 8 bits a faixa vai de -128 a 127. Passar de 127 faz o valor "dar a volta" para -128, o chamado **overflow**.
### Números com parte decimal: IEEE 754
Em ponto flutuante, o número é guardado como em notação científica, só que em base 2: `(-1)^sinal × 1,mantissa × 2^expoente`. Os termos:
- **Sinal**: 1 bit (0 positivo, 1 negativo).
- **Expoente**: diz a "potência de 2" por que multiplicar. É guardado com um deslocamento (viés) para poder ser negativo.
- **Mantissa** (ou fração): os dígitos significativos depois do "1,".

No formato de 64 bits (`double`, usado por `number` em JavaScript) são 1 bit de sinal, 11 de expoente (viés 1023) e 52 de mantissa. Com 52 bits mais o "1" implícito, cabem 53 bits de precisão, cerca de 15 a 17 dígitos decimais.

Por que `0.1` não é exato? Uma fração só tem representação finita em base 2 se o denominador (depois de simplificar) for uma potência de 2. `0,5 = 1/2` e `0,25 = 1/4` são exatos. `0,1 = 1/10` não é, assim como `1/3` não tem fim em base 10. O computador guarda o valor mais próximo que cabe, e a soma de dois valores aproximados gera um erro visível.
## Exemplo prático
Antes de escrever código, experimente no laboratório abaixo. Na aba de inteiros, clique nos bits para ver a soma dos pesos e digite 128 com 8 bits e sinal para provocar um overflow. Na aba de ponto flutuante, escolha `0.1` e compare o valor digitado com o valor realmente guardado.

```embed
name: arquitetura-de-computadores/BitsLab
```

Agora reproduza os mesmos efeitos em código:

```embed
name: lab/CodeLab
props:
  title: Erros de ponto flutuante
  initialInput: "0"
  initialCode: |
    console.log(0.1 + 0.2)
    console.log(0.1 + 0.2 === 0.3)
    console.log(Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON)
    console.log(Number.MAX_SAFE_INTEGER)
    console.log(Number.MAX_SAFE_INTEGER + 2)
    return (-5 >>> 0).toString(2).slice(-8)
```
O primeiro valor impresso é `0.30000000000000004`. A comparação com `===` dá `false`. A forma correta é comparar com uma tolerância (`Number.EPSILON` é a menor diferença entre 1 e o próximo `double`). `Number.MAX_SAFE_INTEGER` vale 2^53 - 1 = 9007199254740991: acima disso, nem todo inteiro tem representação exata. O retorno, `11111011`, mostra o -5 em 8 bits.
## Armadilhas comuns
- Comparar `double` com `===`. Use tolerância.
- Guardar dinheiro em `double`. Use inteiros em centavos ou um tipo decimal.
- Somar um número muito pequeno a um muito grande: o pequeno some (absorção), porque a mantissa não tem bits suficientes.
- Esquecer o overflow em inteiros de largura fixa (C, Java, bancos de dados). Em JavaScript os inteiros são `double`, então o limite seguro é 2^53 - 1.
## Resumo
- Tudo é bit; o significado vem da convenção.
- `n` bits dão `2^n` valores. Com sinal em complemento de dois, a faixa é de `-2^(n-1)` a `2^(n-1) - 1`.
- IEEE 754 guarda sinal, expoente e mantissa. Muitas frações decimais não são exatas em binário.
- Compare decimais com tolerância e não use `double` para dinheiro.
## Exercícios
```quiz
type: choice
question: "Qual é a faixa de valores de um inteiro de 8 bits em complemento de dois?"
options: ["0 a 255", "-128 a 127", "-127 a 128", "-256 a 255"]
answer: 1
explanation: "O bit mais à esquerda vale -128. O menor valor é 10000000 = -128 e o maior é 01111111 = 127."
```
```quiz
type: boolean
question: "Em ponto flutuante binário, 0.1 é guardado de forma exata."
answer: false
explanation: "1/10 não tem representação finita em base 2, assim como 1/3 não tem em base 10. O computador guarda o valor mais próximo."
```
```quiz
type: short
question: "Quantos valores diferentes cabem em 10 bits sem sinal? (um número)"
accept: [1024]
explanation: "Cada bit dobra as combinações: 2^10 = 1024, de 0 a 1023."
```
```quiz
type: choice
question: "Como obter o negativo de um número em complemento de dois?"
options: ["Trocar só o bit mais à esquerda", "Inverter todos os bits e somar 1", "Somar 1 e inverter o bit de sinal", "Multiplicar por 2"]
answer: 1
explanation: "Inverter os bits e somar 1 transforma 00000101 (5) em 11111011 (-5). Isso permite usar o mesmo somador para positivos e negativos."
```
