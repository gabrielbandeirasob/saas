# Controle de ponto

## Precisao

Os calculos usam minutos inteiros. Nao ha arredondamento invisivel para cima ou para baixo; segundos sao descartados ao calcular duracoes.

## Sequencia valida

Sequencia padrao:

1. `clock_in`
2. `break_start`
3. `break_end`
4. `clock_out`

Registros extras usam `extra_in` e `extra_out` apos a saida normal.

Sequencias invalidas sao bloqueadas, por exemplo duas entradas consecutivas, saida sem entrada ou fim de intervalo sem inicio.

## Horas trabalhadas

Soma dos intervalos produtivos:

`clock_in -> break_start`

`break_end -> clock_out`

`extra_in -> extra_out`

## Intervalos

Soma dos periodos:

`break_start -> break_end`

## Horas previstas

Vem da jornada vigente do colaborador para o dia. Mudancas futuras de jornada nao alteram resumos historicos ja fechados.

## Saldo diario

`worked_minutes - expected_minutes`

## Horas extras

`max(balance_minutes - overtime_tolerance_minutes, 0)`

## Atraso

`max(actual_clock_in - expected_start - late_tolerance_minutes, 0)`

## Saida antecipada

`max(expected_end - actual_clock_out - early_leave_tolerance_minutes, 0)`

## Ausencia

Quando o dia possui jornada prevista e nao ha trabalho registrado:

`absence_minutes = expected_minutes`

Ausencias aprovadas podem zerar ou reduzir o impacto conforme `impacts_schedule`.

## Fechamento

Periodo fechado bloqueia alteracoes comuns. Ajustes posteriores exigem permissao, justificativa e nova versao/historico.

## Privacidade

Registros de ponto, IP, localizacao, afastamentos e anexos sao dados sensiveis. Acesso deve respeitar colaborador proprio, gestor autorizado, RH/administrador e auditoria.
