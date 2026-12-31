/** На сайте только игра. Редактор и остальные разделы открываются по адресу с ?edit */
export const showOnly = !new URLSearchParams(location.search).has('edit');
