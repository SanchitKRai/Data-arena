# Topic, worked example, explanation, four independent inputs and nine exercises.
# Reference expressions run only during curriculum generation.
groups = [
("Numbers", "x * 3", "Multiplication scales a value. For division, // rounds down and % returns the remainder.", [7,0,-13,24], [
("Double the balance","Return twice the input.","x*2"),
("Square a distance","Return the square of x.","x**2"),
("Distance from zero","Return the magnitude of x without its sign.","abs(x)"),
("Floor at zero","Replace negative balances with zero. Keep other balances unchanged.","max(0,x)"),
("Whole dozens","Return the number of dozens using floor division, including for negative adjustments.","x//12"),
("Clock hour","Return x hours after midnight on a 24-hour clock, wrapping negative offsets too.","x%24"),
("Signed change","Return 1 for a gain, -1 for a loss and 0 for no change.","(x>0)-(x<0)"),
("Odd or even","Return the string 'even' or 'odd' for x.","'even' if x%2==0 else 'odd'"),
("Bound the adjustment","Clamp x to the inclusive interval from -5 to 10.","min(10,max(-5,x))")]),
("Text cleanup","x.strip().upper()","String methods return new text. Chain them in the order you want them applied.",["  Data Lab  ","","Red-blue 42","A  a\tB"],[
("Normalize labels","Strip surrounding whitespace and convert to lowercase.","x.strip().lower()"),
("Slug a title","Convert to lowercase and replace each run of whitespace with one hyphen. Remove outer whitespace first.","'-'.join(x.lower().split())"),
("Count words","Count words separated by whitespace.","len(x.split())"),
("Extract digits","Join all digits in the original order as a string.","''.join(c for c in x if c.isdigit())"),
("Remove whitespace","Remove every whitespace character. Keep punctuation.","''.join(x.split())"),
("Count vowels","Count occurrences of a, e, i, o, u ignoring case.","sum(c in 'aeiou' for c in x.lower())"),
("First token","Return the first whitespace-delimited word or an empty string if none.","x.split()[0] if x.split() else ''"),
("Initials","Join the first character of each whitespace-delimited word in uppercase.","''.join(w[0].upper() for w in x.split())"),
("Mask numbers","Replace every digit with #, preserving all other characters.","''.join('#' if c.isdigit() else c for c in x)")]),
("Slicing","x[1:3]","Slices start at the first index and stop before the second. Negative indices count from the end.",[[3,6,2,9,4],[8],[],[1,2,3,4]],[
("Preview rows","Return up to the first three items.","x[:3]"),
("Latest rows","Return up to the last two items in order.","x[-2:]"),
("Skip the header","Remove the first item.","x[1:]"),
("Reverse a batch","Return the items in reverse order.","x[::-1]"),
("Alternating samples","Keep items at indices 0, 2, 4 and so on.","x[::2]"),
("Odd positions","Keep items at indices 1, 3, 5 and so on.","x[1::2]"),
("Trim boundaries","Remove both the first and last items. Short lists give an empty list.","x[1:-1]"),
("Rotate left","Move the first item to the end, leaving empty lists empty.","x[1:]+x[:1]"),
("Split a batch","Return two lists inside a list. The first gets half the items rounded down, the second gets the rest.","[x[:len(x)//2],x[len(x)//2:]]")]),
("Filtering","[n for n in x if n > 3]","A condition after the loop controls membership. Preserve order and duplicates unless asked otherwise.",[[0,-2,4,5,5,12],[],[-9,-3,3,2],[10,1,0,6]],[
("Keep gains","Keep strictly positive numbers.","[n for n in x if n>0]"),
("Track losses","Keep only negative values.","[n for n in x if n<0]"),
("Drop zero readings","Keep every nonzero reading.","[n for n in x if n]"),
("Even readings","Keep numbers divisible by two, including zero.","[n for n in x if n%2==0]"),
("Middle band","Keep values from 2 through 5 inclusive.","[n for n in x if 2<=n<=5]"),
("Find outliers","Keep values with absolute value greater than 5.","[n for n in x if abs(n)>5]"),
("Positive squares","Return squares of strictly positive values only.","[n*n for n in x if n>0]"),
("Flag positions","Return zero-based indices of readings greater than or equal to 5.","[i for i,n in enumerate(x) if n>=5]"),
("Above average","Keep values above the arithmetic mean. Return an empty list for empty input.","[n for n in x if n>sum(x)/len(x)]")]),
("Aggregates","sum(x)","Summaries turn many observations into one value. Check the empty case before dividing or taking extremes.",[[4,2,2,0,-3],[],[7],[-8,-4,0,3]],[
("Batch size","Return the number of items.","len(x)"),
("Highest reading","Return the maximum or None for an empty list.","max(x,default=None)"),
("Smallest reading","Return the minimum or None for an empty list.","min(x,default=None)"),
("Range","Return maximum minus minimum, or zero if empty.","max(x)-min(x) if x else 0"),
("Mean reading","Return the arithmetic mean or None if empty.","sum(x)/len(x) if x else None"),
("Exposure","Sum the absolute values.","sum(map(abs,x))"),
("Loss count","Count negative readings.","sum(n<0 for n in x)"),
("Positive share","Return the fraction of all items strictly above zero, or 0 if empty.","sum(n>0 for n in x)/len(x) if x else 0"),
("Median","Return the median, averaging the middle pair for even sizes. Return None if empty.","(sorted(x)[len(x)//2]+sorted(x)[(len(x)-1)//2])/2 if x else None")]),
("String lists","[s.lower() for s in x]","Apply a string method to each element. Use a condition to omit unwanted rows.",[['Tea','tea','Milk','','TOAST'],[],['  hi ',' a','  '],['b','Map','Ant','Anna']],[
("Clean a column","Strip each string and keep even empty results.","[s.strip() for s in x]"),
("Discard blanks","Remove whitespace-only and empty strings. Preserve the original text for retained items.","[s for s in x if s.strip()]"),
("Character counts","Return the length of each string including spaces.","list(map(len,x))"),
("Title labels","Apply Python title case to each string.","[s.title() for s in x]"),
("Join a row","Join all fields with commas, without extra spaces.","','.join(x)"),
("Find T labels","Keep strings beginning with T or t, without trimming.","[s for s in x if s.lower().startswith('t')]"),
("Longest label","Return the first longest string, or None if the input list is empty.","max(x,key=len,default=None)"),
("Sort by length","Sort strings shortest first. Preserve tie order.","sorted(x,key=len)"),
("Canonical tags","Trim and lowercase tags, drop blanks, then return sorted unique tags.","sorted({s.strip().lower() for s in x if s.strip()})")]),
("Distinct values","sorted(set(x))","A set removes repeats. Use counts or dictionary insertion order when the original order matters.",[[3,1,3,5,1,3],[],[2,2],[5,4,0]],[
("Cardinality","Count distinct values.","len(set(x))"),
("Excess rows","Count duplicates beyond the first occurrence of each value.","len(x)-len(set(x))"),
("Uniqueness check","Return a Boolean indicating whether every item is distinct. Empty counts as unique.","len(set(x))==len(x)"),
("First occurrence","Deduplicate while preserving first appearance.","list(dict.fromkeys(x))"),
("Repeated codes","List the distinct repeated values in ascending order.","sorted({n for n in x if x.count(n)>1})"),
("Singletons","Return only values that occur once, in original order.","[n for n in x if x.count(n)==1]"),
("Mode","Return the most frequent item. Break ties by first appearance. Return None if empty.","max(x,key=x.count,default=None)"),
("Second highest","Return the second largest distinct value or None if unavailable.","sorted(set(x))[-2] if len(set(x))>=2 else None"),
("Frequency table","Return a dictionary from each value to its count.","{n:x.count(n) for n in x}")]),
("Dictionaries","list(x.keys())","Iterate over items() for key and value together. Use get for keys that might be absent.",[{'pen':4,'bag':0,'cup':2},{},{'bag':7,'pen':-1},{'z':3,'b':3,'a':5}],[
("Pen inventory","Return the value for pen, defaulting to zero.","x.get('pen',0)"),
("Inventory total","Sum all values, including adjustments.","sum(x.values())"),
("Alphabetical keys","Return a sorted list of keys.","sorted(x)"),
("Available items","Return keys with positive values in insertion order.","[k for k,v in x.items() if v>0]"),
("Remove zero stock","Return a dictionary excluding entries whose value is zero.","{k:v for k,v in x.items() if v!=0}"),
("Restock","Return a dictionary with 2 added to every value.","{k:v+2 for k,v in x.items()}"),
("Uppercase keys","Return a dictionary with uppercase keys and original values.","{k.upper():v for k,v in x.items()}"),
("Top item","Return the key with the highest value. Use the first in a tie and None if empty.","max(x,key=x.get,default=None)"),
("Stock ranking","Return keys sorted by descending value. Keep insertion order for ties.","sorted(x,key=x.get,reverse=True)")]),
("Paired columns","list(zip(*x))","x contains two lists. zip pairs them up to the shorter length. *x unpacks the two columns.",[[[2,5,3],[4,1,3]],[[],[]],[[8,2],[3]],[[1],[-1,7]]],[
("Pair sums","Add corresponding items and return a list. Ignore unmatched items.","[a+b for a,b in zip(*x)]"),
("Pair differences","Subtract the second column from the first, pairwise. Ignore unmatched items.","[a-b for a,b in zip(*x)]"),
("Dot product","Sum products of matching pairs only.","sum(a*b for a,b in zip(*x))"),
("Compare columns","Count matching positions where the first value is greater than the second.","sum(a>b for a,b in zip(*x))"),
("Pair maxima","Return the larger value from each complete pair.","[max(pair) for pair in zip(*x)]"),
("Missing pairs","Count items left over after pairing.","abs(len(x[0])-len(x[1]))"),
("Combine columns","Return the entire first list followed by the entire second list.","x[0]+x[1]"),
("Shared identifiers","Return sorted distinct values present in both lists, regardless of position.","sorted(set(x[0]) & set(x[1]))"),
("Exclusive identifiers","Return sorted distinct values present in exactly one list.","sorted(set(x[0]) ^ set(x[1]))")]),
("Nested lists","[len(row) for row in x]","An outer loop selects rows and an inner loop visits their cells. Some rows may be empty.",[[[2,3],[4],[]],[],[[-1,2],[0,7],[1,4]],[[8],[],[5,1,2]]],[
("Flatten rows","Return one list containing every item in row order.","[n for row in x for n in row]"),
("Row totals","Return the sum of each row, using zero for empty rows.","[sum(row) for row in x]"),
("Cell count","Count individual cells across all rows.","sum(map(len,x))"),
("Empty rows","Count empty rows.","x.count([])"),
("Row leaders","Return the first item of each nonempty row.","[row[0] for row in x if row]"),
("Row peaks","Return the maximum of each row, using None for empty rows.","[max(row,default=None) for row in x]"),
("Matrix sum","Sum all cells into one number.","sum(map(sum,x))"),
("Reverse each row","Reverse each row without changing row order.","[row[::-1] for row in x]"),
("Common columns","Transpose into a list of lists, stopping at the shortest row.","[list(col) for col in zip(*x)]")]),
("Time series","[b-a for a,b in zip(x,x[1:])]","Pairing a sequence with a shifted copy compares neighbors. Use x[:i+1] to include the current observation.",[[4,7,7,1,8],[],[3],[5,3,2,2]],[
("Count increases","Count strictly increasing adjacent steps.","sum(b>a for a,b in zip(x,x[1:]))"),
("Count declines","Count strictly decreasing adjacent steps.","sum(b<a for a,b in zip(x,x[1:]))"),
("Flat steps","Count adjacent pairs with equal readings.","sum(a==b for a,b in zip(x,x[1:]))"),
("Running total","Return cumulative sums, one per reading.","[sum(x[:i+1]) for i in range(len(x))]"),
("Running peak","Return the highest value seen so far at each position.","[max(x[:i+1]) for i in range(len(x))]"),
("Two point average","Return the mean of each complete pair of neighboring values.","[(a+b)/2 for a,b in zip(x,x[1:])]"),
("Net movement","Return last minus first, or 0 if empty.","x[-1]-x[0] if x else 0"),
("Largest swing","Return the largest absolute change between neighbors or 0 without a pair.","max((abs(b-a) for a,b in zip(x,x[1:])),default=0)"),
("Lag by one","Replace each item with its predecessor, using None for the first. Empty stays empty.","[None]+x[:-1] if x else []")]),
("Missing data","[v for v in x if v is not None]","Use is None to distinguish a missing observation from a valid zero.",[[None,0,3,None,5],[],[None,None],[4,-2,0,6]],[
("Null count","Count None entries.","x.count(None)"),
("Null mask","Return a list of Booleans, True at missing entries.","[v is None for v in x]"),
("Zero fill","Replace each None with zero.","[0 if v is None else v for v in x]"),
("Missing indices","List zero-based positions containing None.","[i for i,v in enumerate(x) if v is None]"),
("Complete batch","Return True if there are no missing entries, including for empty input.","None not in x"),
("Observed total","Sum nonmissing values.","sum(v for v in x if v is not None)"),
("First observation","Return the first nonmissing value or None.","next((v for v in x if v is not None),None)"),
("Observed mean","Average nonmissing values, or return None when there are none.","sum(v for v in x if v is not None)/(len(x)-x.count(None)) if len(x)>x.count(None) else None"),
("Missing share","Return the fraction of missing entries, or zero for empty input.","x.count(None)/len(x) if x else 0")])
]

import json
from pathlib import Path

def generate():
    bank=[]
    for topic, example, hint, inputs, problems in groups:
        for title, task, reference in problems:
            def solve(expr, value):
                return repr(eval(expr, {'x':value}))
            bank.append(dict(id='py-'+title.lower().replace(' ','-'),domain='Python',topic=topic,title=title,task=task,hint=hint,
                example=f'x = {inputs[0]!r}\nprint({example})\n# {solve(example,inputs[0])}',
                starter='def solve(x):\n    ',cases=[[repr(v),solve(reference,v)] for v in inputs]))
    return bank

if __name__=='__main__':
    path=Path(__file__).parent/'src/data/python.json'
    path.write_text(json.dumps(generate(),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
