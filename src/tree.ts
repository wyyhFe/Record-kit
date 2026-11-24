/**
 * 树结构工具（零依赖、纯函数）。
 * `handleTree` 为核心：扁平列表（id/parentId）→ 树；其余为纯管理端场景的高频操作。
 *
 * `handleTree` 提取自 vue-pure-admin（MIT License）。
 */

/** 树节点：children/pathList 为可选，其余字段不限定 */
export interface TreeNode {
  children?: TreeNode[]
  pathList?: Array<number | string>
  [key: string]: unknown
}

/**
 * 扁平列表 → 树。
 * @param data      数据源
 * @param id        id 字段名，默认 'id'
 * @param parentId  父节点字段名，默认 'parentId'
 * @param children  子节点字段名，默认 'children'
 */
export function handleTree<T extends Record<string, any>>(
  data: T[],
  id = 'id',
  parentId = 'parentId',
  children = 'children'
): T[] {
  if (!Array.isArray(data)) {
    console.warn('data must be an array')
    return []
  }

  const childrenListMap: Record<string, T[]> = {}
  const nodeIds: Record<string, T> = {}
  const tree: T[] = []

  for (const d of data) {
    const pid = d[parentId]
    if (childrenListMap[pid] == null) {
      childrenListMap[pid] = []
    }
    nodeIds[d[id]] = d
    childrenListMap[pid].push(d)
  }

  for (const d of data) {
    if (nodeIds[d[parentId]] == null) {
      tree.push(d)
    }
  }

  for (const t of tree) {
    adaptToChildrenList(t)
  }

  function adaptToChildrenList(o: T): void {
    if (childrenListMap[o[id]] !== null) {
      ;(o as Record<string, unknown>)[children] = childrenListMap[o[id]]
    }
    const list = o[children] as T[] | undefined
    if (list) {
      for (const c of list) {
        adaptToChildrenList(c)
      }
    }
  }
  return tree
}

/**
 * 为树中每个节点补充 id/parentId/pathList 层级关系（原地修改）。
 */
export function buildHierarchyTree(
  tree: TreeNode[],
  pathList: Array<number | string> = []
): TreeNode[] {
  if (!Array.isArray(tree)) {
    console.warn('tree must be an array')
    return []
  }
  if (tree.length === 0) return []
  for (const [key, node] of tree.entries()) {
    node.id = key
    node.parentId = pathList.length ? pathList[pathList.length - 1] : null
    node.pathList = [...pathList, key]
    if (node.children && node.children.length > 0) {
      buildHierarchyTree(node.children, node.pathList)
    }
  }
  return tree
}

/**
 * 父级下仅剩单个 child 时删除 children，并按 pathList 组建唯一 uniqueId（原地修改）。
 */
export function deleteChildren(
  tree: TreeNode[],
  pathList: Array<number | string> = []
): TreeNode[] {
  if (!Array.isArray(tree)) {
    console.warn('tree must be an array')
    return []
  }
  if (tree.length === 0) return []
  for (const [key, node] of tree.entries()) {
    if (node.children && node.children.length === 1) delete node.children
    node.id = key
    node.parentId = pathList.length ? pathList[pathList.length - 1] : null
    const pl = [...pathList, key]
    node.pathList = pl
    node.uniqueId = pl.length > 1 ? pl.join('-') : pl[0]
    if (node.children && node.children.length > 0) {
      deleteChildren(node.children, pl)
    }
  }
  return tree
}

/**
 * 广度优先遍历，按 uniqueId 找节点（配合 deleteChildren 使用）。
 */
export function getNodeByUniqueId(
  tree: TreeNode[],
  uniqueId: number | string
): TreeNode | undefined {
  if (!Array.isArray(tree)) {
    console.warn('tree must be an array')
    return undefined
  }
  const item = tree.find(node => node.uniqueId === uniqueId)
  if (item) return item
  const childrenList = tree
    .filter(node => node.children)
    .map(i => i.children)
    .flat(1) as TreeNode[]
  return getNodeByUniqueId(childrenList, uniqueId)
}

/**
 * 向指定 uniqueId 节点追加字段（原地 Object.assign）。
 */
export function appendFieldByUniqueId(
  tree: TreeNode[],
  uniqueId: number | string,
  fields: object
): TreeNode[] {
  if (!Array.isArray(tree)) {
    console.warn('tree must be an array')
    return []
  }
  for (const node of tree) {
    if (node.uniqueId === uniqueId) {
      Object.assign(node, fields)
    }
    if (node.children && node.children.length > 0) {
      appendFieldByUniqueId(node.children, uniqueId, fields)
    }
  }
  return tree
}
