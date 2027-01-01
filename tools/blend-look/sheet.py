import sys; from PIL import Image
n=sys.argv[1:]; S=Image.new('RGB',(1600,400*len(n)))
for r,k in enumerate(n):
  for i in range(4): S.paste(Image.open(f'shots/p_{k}_{i}.png').convert('RGB'),(i*400,r*400))
S.save('shots/p.png')
