import json
from collections import Counter

N = "—（不念）"
R = [
# W1
("W1 基数词","W1-01","TYPE","百位以上用 and","Rx: ＿＿＿ mg","Three hundred and sixty-five milligrams.","365","","百位与十位之间必须 and"),
("W1 基数词","W1-02","TYPE","千位读法","Rx: ＿＿＿＿ mg","One thousand two hundred and thirty-four patients.","1234","","四位数分两段读，百位前加 and"),
("W1 基数词","W1-03","TYPE","编号逐位读","Rx: Room ＿＿＿","The patient is in Room 305.","305","","编号逐位读：three oh five"),
("W1 基数词","W1-04","TYPE","年份读法","Born in ＿＿＿＿","She was born in 2008.","2008","","2008 读 two thousand and eight"),
("W1 基数词","W1-05","DRAG","拼写 forty（没有 u）","Rx: ＿＿＿＿＿ mg（5 格）","Forty milligrams.","forty","f · o · r · t · y · e · e · n","四十没有 u；e / n 是 fourteen 的干扰块"),
("W1 基数词","W1-06","DRAG","拼写 ninety（nine 去 e）","Rx: ＿＿＿＿＿＿ ml（6 格）","Ninety millilitres.","ninety","n · i · n · e · t · y · e","nine 去 e 加 ty"),
("W1 基数词","W1-07","CHOOSE","确数 hundred 不加 s","There are ＿＿＿ students in our school.",N,"two hundred","two hundreds / two hundred of","有确数不加 s"),
("W1 基数词","W1-08","CHOOSE","概数 hundreds of","＿＿＿ people came to the party.",N,"Hundreds of","Hundred of / Two hundreds","概数才加 s 加 of"),
("W1 基数词","W1-09","CHOOSE","a thirteen-year-old","He is ＿＿＿ boy.",N,"a thirteen-year-old","a thirteen-years-old / a thirteen year old","作定语 year 不加 s"),
("W1 基数词","W1-10","CHOOSE","teen 与 ty｜ve 变 f","＿＿＿ patients are waiting.",N,"fifteen","fifty / fiveteen","ve 变 f：fifteen / fifty"),
("W1 基数词","W1-11","CHOOSE","时刻读法 → 数字","（只给三个时间，不给文字）","Take it at a quarter past seven.","7:15","6:45 / 7:50","a quarter past seven = 七点一刻"),
("W1 基数词","W1-12","CHOOSE","时刻读法 → 数字","（只给三个时间，不给文字）","Take it at eight thirty.","8:30","8:13 / 9:30","eight thirty = 直接读时+分"),

# W2
("W2 序数词","W2-01","TYPE","21st｜缩写看个位","On the ＿＿＿ of May","It's on the twenty-first of May.","21","","21st = twenty-first，缩写看个位"),
("W2 序数词","W2-02","TYPE","twelfth","My ＿＿＿ birthday","Today is my twelfth birthday.","12","","twelve → twelfth，ve 用 f 替"),
("W2 序数词","W2-03","TYPE","ninth（九去 e）","He lives on the ＿＿＿ floor","He lives on the ninth floor.","9","","nine 去 e 再加 th"),
("W2 序数词","W2-04","TYPE","twentieth（y 变 ie）","Her office is on the ＿＿＿ floor","Her office is on the twentieth floor.","20","","twenty → twentieth"),
("W2 序数词","W2-05","DRAG","拼写 eighth（八减 t）","＿＿＿＿＿＿ month（6 格）","August is the eighth month.","eighth","e · i · g · h · t · h · t","只加一个 h，多一块 t 干扰"),
("W2 序数词","W2-06","DRAG","拼写 fifth","The ＿＿＿＿＿ floor（5 格）","It's on the fifth floor.","fifth","f · i · f · t · h · t","five → fifth（ve 变 f）"),
("W2 序数词","W2-07","CHOOSE","序数词前一般加 the","This is ＿＿＿ day of school.",N,"the first","first / a first","序数词前一般加 the"),
("W2 序数词","W2-08","CHOOSE","物主代词后不加 the","This is ＿＿＿ teacher.",N,"my first","my the first / my first the","有物主代词不加 the"),
("W2 序数词","W2-09","CHOOSE","a second = 再来一个","The cake is bad. Give me ＿＿＿ try.",N,"a second","the second / second","a/an + 序数词 = 再一个"),
("W2 序数词","W2-10","CHOOSE","序数词作副词","He ＿＿＿ in the race.",N,"comes first","comes the first / comes a first","作副词时不加 the"),
("W2 序数词","W2-11","CHOOSE","拼写 fortieth","It's her ＿＿＿ birthday.",N,"fortieth","fortyth / fourtieth","forty → fortieth（y 变 ie）"),
("W2 序数词","W2-12","CHOOSE","second 别写 twoth","February is ＿＿＿ month of a year.",N,"the second","the two / the twoth","two → second"),

# W3
("W3 日期","W3-01","TYPE","美式日期｜月+日","December ＿＿＿","Christmas Day is on December 25th.","25","","美式：December 25th"),
("W3 日期","W3-02","TYPE","日期听写","September ＿＿＿","Teachers' Day is on September 10th.","10","","September 缩写 Sept.（四点）"),
("W3 日期","W3-03","TYPE","月份序数","＿＿＿ month of a year","July is the seventh month of a year.","7","","July 是第七个月"),
("W3 日期","W3-04","TYPE","英式读法｜日+月","The ＿＿＿ of December","The exam is on the seventeenth of December.","17","","英式：日+月"),
("W3 日期","W3-05","DRAG","拼写 February","＿＿＿＿＿＿＿＿ has only twenty-eight days.（8 格）","February has only twenty-eight days.","February","F · e · b · r · u · a · r · y · i","Feb-ru-ary，多一块 i 干扰"),
("W3 日期","W3-06","CHOOSE","月份首字母大写","We go on holiday in ＿＿＿.",N,"August","august / Aug.","月份首字母必须大写；缩写 Aug. 带点"),
("W3 日期","W3-07","DRAG","拼写 May","My birthday is in ＿＿＿.（3 格）","My birthday is in May.","May","M · a · y · e · l","May 三个字母，缩写不加点；首字母大写"),
("W3 日期","W3-08","CHOOSE","on + 具体某天","We have a party ＿＿＿ December 31st.",N,"on","in / at","有「日」就用 on"),
("W3 日期","W3-09","CHOOSE","in + 月份","We go back to school ＿＿＿ September.",N,"in","on / at","in + 年 / 月 / 季节"),
("W3 日期","W3-10","CHOOSE","What day 问星期","— ＿＿＿ is it today? — It's Thursday.",N,"What day","What's the date / When","问星期用 What day"),
("W3 日期","W3-11","CHOOSE","When 问具体哪天","— ＿＿＿ your birthday? — It's on May 3rd.",N,"When is","What day is / What's the date of","问「哪一天」用 When，答语带 on"),
("W3 日期","W3-12","TYPE","月份数字｜听整句填月","＿＿＿ 17th, 2026","December the seventeenth, twenty twenty-six.","12","","December 是第 12 个月，听到月名填数字"),

# W4
("W4 星期与次数","W4-01","TYPE","three times｜time 加 s","＿＿＿ times a week","We have PE classes three times a week.","3","","三次 three times"),
("W4 星期与次数","W4-02","TYPE","twice = 两次","＿＿＿ times a week","I go swimming twice a week.","2","","两次用 twice，不说 two times"),
("W4 星期与次数","W4-03","TYPE","一周七天","＿＿＿ days in a week","There are seven days in a week.","7","","七天首字母永远大写"),
("W4 星期与次数","W4-04","TYPE","每周几节课","＿＿＿ English classes every week","We have four English classes every week.","4","","every 前不用 on"),
("W4 星期与次数","W4-05","DRAG","拼写 Wednesday","The test is on ＿＿＿＿＿＿＿＿＿（9 格）","The test is on Wednesday.","Wednesday","W · e · d · n · e · s · d · a · y","拆 wed-nes-day 记"),
("W4 星期与次数","W4-06","DRAG","拼写 Thursday（别混 Tuesday）","We have art on ＿＿＿＿＿＿＿＿（8 格）","We have art on Thursday.","Thursday","T · h · u · r · s · d · a · y · e","Thurs- 不是 Tues-"),
("W4 星期与次数","W4-07","CHOOSE","at the weekend","I play basketball ＿＿＿.",N,"at the weekend","on the weekend / in the weekend","英式 at the weekend"),
("W4 星期与次数","W4-08","CHOOSE","this + 星期，不用 on","I have a test ＿＿＿.",N,"this Monday","on this Monday / in this Monday","this / last / next 前不用 on"),
("W4 星期与次数","W4-09","CHOOSE","一次用 once","I clean my room ＿＿＿ a day.",N,"once","one time / one times","一次用 once"),
("W4 星期与次数","W4-10","CHOOSE","三次要加 s","He goes swimming ＿＿＿ a week.",N,"three times","three time / three time's","三次要加 s"),
("W4 星期与次数","W4-11","CHOOSE","How often 问频率","— ＿＿＿ do you play football? — Twice a week.",N,"How often","How long / How many","问频率用 How often"),
("W4 星期与次数","W4-12","CHOOSE","频率副词位置","He ＿＿＿ late for work.",N,"is never","never is / is never not","频率副词在 be 后、实义动词前"),

# W5
("W5 易错点冲刺","W5-01","TYPE","21st｜缩写看个位","the ＿＿＿ of May","It's the twenty-first of May.","21","","21st，缩写看个位"),
("W5 易错点冲刺","W5-02","TYPE","确数 hundred","＿＿＿ people work here","Five hundred people work here.","500","","有确数不加 s"),
("W5 易错点冲刺","W5-03","TYPE","ninth","the ＿＿＿ of May","The ninth of May is a Saturday.","9","","nine 去 e 再加 th"),
("W5 易错点冲刺","W5-04","TYPE","twelfth","the ＿＿＿ of March","My birthday is on the twelfth of March.","12","","twelve → twelfth"),
("W5 易错点冲刺","W5-05","DRAG","拼写 forty","There are ＿＿＿＿＿ students here.（5 格）","There are forty students here.","forty","f · o · r · t · y · e · e · n","四十没有 u"),
("W5 易错点冲刺","W5-06","DRAG","拼写 eighth","the ＿＿＿＿＿＿ floor（6 格）","He lives on the eighth floor.","eighth","e · i · g · h · t · h · t","八减 t，只加一个 h"),
("W5 易错点冲刺","W5-07","CHOOSE","概数 hundreds of","＿＿＿ books are on the shelf.",N,"Hundreds of","Hundred of / Two hundreds","概数才加 s 加 of"),
("W5 易错点冲刺","W5-08","CHOOSE","有「日」就用 on","The party is ＿＿＿ December 17th.",N,"on","in / at","有日就用 on"),
("W5 易错点冲刺","W5-09","CHOOSE","日期必须用序数词","My birthday is on December ＿＿＿.",N,"17th","17 / seventeenths","日期必须用序数词"),
("W5 易错点冲刺","W5-10","CHOOSE","一次用 once","I watch TV ＿＿＿ a week.",N,"once","one time / one times","一次用 once"),
("W5 易错点冲刺","W5-11","CHOOSE","序数词前别丢 the","He is ＿＿＿ student to finish.",N,"the first","first / a first","序数词前别丢 the"),
("W5 易错点冲刺","W5-12","CHOOSE","确数 hundred 不加 s","There are ＿＿＿ students in our school.",N,"two hundred","two hundreds / two hundred of","确数不加 s"),
]

cols = ["关卡","编号","题型","考点","屏幕题干（显示）","音频（仅听力题念）","正确答案","选项 / 字母块","中文记忆点","你的批注"]
data = [list(r) + [""] for r in R]
assert len(data) == 60, len(data)
print(Counter(r[2] for r in R))
print(Counter(r[0] for r in R))
print("非听力题数：", sum(1 for r in R if r[5] == N))

payload = {"sheets": [{"name": "题库 60 题", "header": True, "mode": "overwrite", "columns": cols, "data": data}]}
with open("bank3.json","w",encoding="utf-8") as f: json.dump(payload, f, ensure_ascii=False)
print("ok")
