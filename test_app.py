import unittest
from engine import *
from streamlit.testing.v1 import AppTest
class Review(unittest.TestCase):
    def test_flags(self):
        a,b,c=reconcile(SCHEDULE,NOTES)
        self.assertEqual([a['GBP'],b['GBP'],c['GBP']],[888,None,1596])
        self.assertEqual(b['Check'],'FD60 vs FD30')
    def test_ambiguous(self):
        for change in ['unknown','white paint oak veneer','oak veneer FD60','oak veneer 930x2040']:
            self.assertIsNone(reconcile(SCHEDULE,NOTES.replace('oak veneer',change))[0]['GBP'])
    def test_duplicates(self):
        with self.assertRaises(ValueError): reconcile(SCHEDULE,NOTES+'\n'+NOTES)
    def test_ui(self):
        app=AppTest.from_file('app.py').run()
        self.assertEqual(len(app.warning),1)
        app.text_area[1].set_value(NOTES.replace('FD30 painted','FD60 painted')).run()
        self.assertFalse(app.exception)
        self.assertFalse(app.warning)
        app.checkbox[0].check().run()
        self.assertEqual(app.metric[2].value,'£2,939')
