/** Когда квиз будет готов, поставьте false: на сайте останется только кнопка «Играть». */
export const EDITING = true;
/** Посмотреть будущий вид, ничего не меняя: добавить к адресу ?final */
export const showOnly = !EDITING || new URLSearchParams(location.search).has('final');
