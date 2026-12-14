// Keep technical response bodies out of user-facing setup errors.
export function requestErrorText(error, language='ru') {
  const pick=(ru,uz,en)=>({ru,uz,en}[language]||ru)
  const status=Number(error?.status)||Number(String(error?.message||error).match(/^HTTP (\d+)$/)?.[1])
  const message=String(error?.message||error||'')
  const known=[
    [/Gateway is not reachable/i,['Нет связи с сервером активации. Подключите интернет телефона и проверьте его доступность. Можно использовать подписанный файл.','Faollashtirish serveri bilan aloqa yo‘q. Telefon internetini ulang yoki imzolangan fayldan foydalaning.','The activation server is unreachable. Connect phone internet and check connectivity, or use a signed file.']],
    [/Activation code.*(expired|used)|code.*already.*used/i,['Код истёк или уже использован. Создайте новый код для этого поста на сервере активации.','Kod eskirgan yoki ishlatilgan. Ushbu post uchun yangi kod yarating.','The code expired or was already used. Generate a new code for this station.']],
    [/Station access is revoked or archived/i,['Пост отозван или архивирован. Проверьте его статус в разделе лицензий сервера активации.','Post bekor qilingan yoki arxivlangan. Serverda litsenziya holatini tekshiring.','The station is revoked or archived. Review its status in the activation server licence section.']],
    [/Hardware identity is incomplete/i,['Не удалось прочитать идентификатор платы. Проверьте выбранную модель и повторите проверку.','Plata identifikatori o‘qilmadi. Tanlangan modelni tekshiring.','The controller identity is incomplete. Verify the selected board and retry.']],
    [/Another maintenance operation is pending/i,['Предыдущая операция ещё выполняется. Дождитесь её завершения и обновите состояние.','Oldingi amal hali bajarilmoqda. Tugashini kuting va holatni yangilang.','A maintenance operation is already running. Wait for completion and refresh the status.']],
    [/Post commissioning is already complete|Commissioning access is closed/i,['Установка уже завершена. Откройте вход в управление; повторный сброс не требуется.','Sozlash yakunlangan. Boshqaruvga kiring; qayta tiklash shart emas.','Setup is already complete. Open management sign-in; another reset is not required.']],
  ]
  for(const [pattern,text] of known)if(pattern.test(message))return pick(...text)
  if(status>=500)return pick('Служба поста временно недоступна. Дождитесь восстановления связи и обновите состояние.','Post xizmati vaqtincha mavjud emas. Aloqa tiklanishini kuting va holatni yangilang.','The station service is temporarily unavailable. Wait for reconnection, then refresh the status.')
  if(status===401||status===403)return pick('Доступ не подтверждён. Обновите страницу и войдите снова.','Kirish tasdiqlanmadi. Sahifani yangilang va qayta kiring.','Access was not confirmed. Refresh the page and sign in again.')
  if(status===409)return pick('Действие сейчас недоступно. Проверьте состояние поста и незавершённые операции.','Hozir amalni bajarib bo‘lmaydi. Post holatini va tugallanmagan amallarni tekshiring.','This action is currently unavailable. Check the station state and unfinished operations.')
  if(status)return pick('Не удалось выполнить запрос. Проверьте введённые данные и обновите состояние.','So‘rov bajarilmadi. Kiritilgan ma’lumotlarni tekshiring va holatni yangilang.','The request could not be completed. Check the entered data and refresh the status.')
  if(error?.name==='TypeError'||error?.name==='TimeoutError'||error?.name==='AbortError')return pick('Нет ответа от поста. Проверьте соединение и повторите проверку.','Post javob bermayapti. Ulanishni tekshiring va qayta tekshiring.','The station did not respond. Check the connection and retry the check.')
  return error?.message||String(error||'')
}
