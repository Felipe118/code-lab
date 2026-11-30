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
  'big-o/GrowthChart': defineAsyncComponent(() => import('./big-o/GrowthChart.vue')),
  'big-o/OpCounterLab': defineAsyncComponent(() => import('./big-o/OpCounterLab.vue')),
  'lab/CodeLab': defineAsyncComponent(() => import('@/components/lab/CodeLab.vue')),
}
