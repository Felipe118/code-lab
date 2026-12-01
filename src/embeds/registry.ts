import { defineAsyncComponent, type Component } from 'vue'

/**
 * Registro de visualizações e laboratórios usados nos blocos ```embed das lições.
 * A chave é o `name` do bloco; carregar com defineAsyncComponent mantém o bundle inicial pequeno.
 */
export const embeds: Record<string, Component> = {
  'algoritmos/BinarySearchViz': defineAsyncComponent(() => import('./algoritmos/BinarySearchViz.vue')),
  'algoritmos/SortingViz': defineAsyncComponent(() => import('./algoritmos/SortingViz.vue')),
  'algoritmos/GraphTraversalViz': defineAsyncComponent(() => import('./algoritmos/GraphTraversalViz.vue')),
  'algoritmos/DPTableViz': defineAsyncComponent(() => import('./algoritmos/DPTableViz.vue')),
  'estruturas-de-dados/HashTableViz': defineAsyncComponent(() => import('./estruturas-de-dados/HashTableViz.vue')),
  'estruturas-de-dados/BSTViz': defineAsyncComponent(() => import('./estruturas-de-dados/BSTViz.vue')),
  'estruturas-de-dados/HeapViz': defineAsyncComponent(() => import('./estruturas-de-dados/HeapViz.vue')),
  'estruturas-de-dados/LinkedListViz': defineAsyncComponent(() => import('./estruturas-de-dados/LinkedListViz.vue')),
  'big-o/GrowthChart': defineAsyncComponent(() => import('./big-o/GrowthChart.vue')),
  'big-o/OpCounterLab': defineAsyncComponent(() => import('./big-o/OpCounterLab.vue')),
  'arquitetura-de-computadores/BitsLab': defineAsyncComponent(() => import('./arquitetura-de-computadores/BitsLab.vue')),
  'arquitetura-de-computadores/CpuCycleViz': defineAsyncComponent(() => import('./arquitetura-de-computadores/CpuCycleViz.vue')),
  'arquitetura-de-computadores/CacheLocalityViz': defineAsyncComponent(
    () => import('./arquitetura-de-computadores/CacheLocalityViz.vue'),
  ),
  'arquitetura-de-computadores/SchedulerViz': defineAsyncComponent(() => import('./arquitetura-de-computadores/SchedulerViz.vue')),
  'concorrencia/RaceConditionViz': defineAsyncComponent(() => import('./concorrencia/RaceConditionViz.vue')),
  'concorrencia/DeadlockViz': defineAsyncComponent(() => import('./concorrencia/DeadlockViz.vue')),
  'concorrencia/EventLoopViz': defineAsyncComponent(() => import('./concorrencia/EventLoopViz.vue')),
  'concorrencia/ProducerConsumerViz': defineAsyncComponent(() => import('./concorrencia/ProducerConsumerViz.vue')),
  'lab/CodeLab': defineAsyncComponent(() => import('@/components/lab/CodeLab.vue')),
}
