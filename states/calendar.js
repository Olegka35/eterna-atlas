// В каждом сезоне последовательно идут месяцы Скал, Ветров, Волн и Молний.
// Временной отрезок заканчивается после 11-го дня Летних Ветров 400 года.
const serviceCalendar = {
 seasons:['Зима','Весна','Лето','Осень'],
 adjectives:['Зимние','Весенние','Летние','Осенние'],
 months:['Скалы','Ветры','Волны','Молнии'],
 day(date){
  const [year,month,day]=date.split('-').map(Number);
  if(!/^\d{3}-\d{2}-\d{2}$/.test(date)||month<1||month>16||day<1||day>24)
   throw Error('Ошибка в дате Круга Скал '+date);
  return ((year-398)*16+month-1)*24+day-1;
 },
 get end(){return this.day('400-10-12')}
};
